// Offline multi-view registration. Fit an embedded 3D deformation graph to
// the observed contours, preserving the distances between nearby controls.
// No pixels, masks, or render-target coordinates are used for playback.
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <future>
#include <string>
#include <vector>
using namespace std;
using byte_t=uint8_t;
constexpr int stride=128,grid=stride*stride,origin=64+32*stride;
struct V {
  float x=0,y=0,z=0;
  V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
  V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
  V operator*(float s)const{return {x*s,y*s,z*s};}
  float dot(V a)const{return x*a.x+y*a.y+z*a.z;}
  float sq()const{return dot(*this);}
  V limit(float d)const{return sq()>d*d?*this*(d/sqrtf(sq())):*this;}
};
using Points=vector<V>;
struct View {
  V right,up,depth;
  View(int dir,int angle){
    float a=dir*M_PI/4,p=angle*M_PI/180,c=cosf(a),s=sinf(a),h=cosf(p),v=sinf(p);
    right={c,0,s};up={v*s,h,-v*c};depth={-h*s,v,h*c};
  }
  V to(V v)const{return {v.dot(right),v.dot(up),v.dot(depth)};}
  V from(V v)const{return right*v.x+up*v.y+depth*v.z;}
};
struct Bind{byte_t index[4],weight[4];};
struct Edge{int j;float stiffness;V rest;};
struct Sample {V p;int i;};
struct Transform {
  struct Row {V r;float t;};
  Row rows[3];
  V apply(V a)const{
    return {rows[0].r.dot(a)+rows[0].t,rows[1].r.dot(a)+rows[1].t,rows[2].r.dot(a)+rows[2].t};
  }
};
template<class T> void readN(ifstream& in,T *p,size_t n){
  in.read((char*)p,n*sizeof(T));if(!in)throw runtime_error("incomplete fitting input");
}
int getInt(ifstream& in){int i;readN(in,&i,1);return i;}
struct Data {
 int groups,samples,frames,names;
 vector<byte_t> part,rigid,landmark;vector<Bind> bind;vector<Points> pose;vector<int> lengths;
 vector<array<Transform,72>> cameras;
 Points socket;
 ifstream refs;
 Data(string path):refs(path+"/reference.bin",ios::binary){
   ifstream geo(path+"/points.bin",ios::binary);
   groups=getInt(geo);samples=getInt(geo);
   frames=getInt(refs);names=getInt(refs);
   assert(groups>0&&groups<256&&frames>0&&frames<10000);
   part.resize(groups);bind.resize(samples);lengths.resize(names);
   rigid.resize(groups);readN(geo,part.data(),groups);readN(geo,rigid.data(),groups);readN(geo,bind.data(),samples);
   landmark.resize(samples);readN(geo,landmark.data(),samples);
   readN(refs,lengths.data(),names);
   cameras.resize(frames);socket.resize(frames);
   for(int i=0;i<frames;i++){
     pose.emplace_back(samples);readN(geo,pose.back().data(),samples);readN(geo,&socket[i],1);readN(geo,cameras[i].data(),72);
   }
 }
};
const int adj[4]={-1,1,-stride,stride};
#include "heading.hpp"
struct Fit {
 const Data& data;
 vector<vector<Edge>> links;
 Points base,pos,delta,goal,initial;
 V socket;
 V previous;
 bool freeBlade=false,diving=false;
 int bottomRow=0,stem=0;
 V endPoint;
 float air=0,edgeWidth=.83f,row=70;
 vector<float> mass,free;
 vector<Sample> border;
 vector<V> ref;
 array<Points,2> colour;
 int ids[grid]={};
 vector<int> used;
 int n;
 Fit(const Data& d):data(d),links(d.groups),base(d.samples),pos(d.samples),delta(d.groups),
   goal(d.groups),initial(d.groups),mass(d.groups),free(d.samples),n(d.groups){}
 // First align the main mass, independently of the tail. From above the
 // lowest pixel may be the end of the blade, not the contact point.
 V alignMass(const vector<uint16_t>& target,V shift,float ground,bool raised){
   byte_t mask[grid]={};vector<int> body;
   for(auto s:target)mask[s&16383]=1;
   for(int k:used){
     int g=data.rigid[data.bind[ids[k]-1].index[0]];
     if(g!=2&&g<7)body.push_back(k);
   }
   float best=-1e9;V result;
   const int first=freeBlade?max(-20,int(-ground)-24):max(0,int(-ground)-24);
   for(int y=raised?first:0;y<=(raised?int(-ground)+12:0);y++){
     for(int x=-8;x<=8;x++){
       float val=-.57f*x*x-.03f*(y+ground)*(y+ground)-.44f*(x-shift.x)*(x-shift.x);
       int d=x+y*stride;
       for(int k:body)if(k+d>=0&&k+d<grid)val+=mask[k+d];
       if(val>best){best=val;result={float(x),float(y),0};}
     }
   }
   return result;
 }
 // Coarse-to-fine search of the three rotational DOFs of the tail.
 // Each candidate rotates the whole blade about the anatomical socket.
 // Penalize penetration and changes in angular velocity at a reversal.
 void aimBlade(const vector<uint16_t>& target,V offset,const View& view,bool raised){
   Points blade;
   byte_t body[grid]={},inside[grid]={};
   int seen[grid]={},id=0;
   auto slot=[](V p){return origin+int(floorf(p.x))+stride*int(floorf(p.y));};
   float low=100;
   for(int i=0;i<data.samples;i++){
     if(data.part[data.bind[i].index[0]]==2){blade.push_back(base[i]-socket);continue;}
     int s=slot(base[i]+offset);
     low=min(low,base[i].y+offset.y);
     if(s>stride&&s<grid-stride){body[s]=1;for(int a:adj)body[s+a]=1;}
   }
   for(auto p:target)inside[p&16383]=1;
   const V pivot=socket+offset,up=view.to({0,1,0});
   struct Rotation{
     Heading h;
     float s,c;
     Rotation(V angle):h(angle.y,angle.x),s(sinf(angle.z*M_PI/180)),c(cosf(angle.z*M_PI/180)){}
     V operator()(V p)const{
       p=h.apply(p);
       return {c*p.x-s*p.y,s*p.x+c*p.y,p.z};
     }
   };
   float best=-1e9;V solution;
   auto score=[&](V a){
     if(a.sq()>(freeBlade?155*155:82*82))return;
     ++id;
     Rotation spin(a);
     float value=freeBlade?-.001f*a.sq()-.001f*(a-previous).sq():
                           -.008f*a.sq()-.012f*(a-previous).sq();
     float bottom=0,border=low,nearest=1e6f;
     for(auto p:blade){
       V v=spin(p);
       if(freeBlade){
         V gap=v+pivot-endPoint;
         nearest=min(nearest,gap.x*gap.x+gap.y*gap.y);
       }
       bottom=min(bottom,up.dot(v+socket));
       border=min(border,v.y+pivot.y);
       int j=slot(v+pivot);
       if(j<stride||j>=grid-stride||seen[j]==id||body[j])continue;
       seen[j]=id;
       value+=inside[j]?1.f:-1.04f;
     }
     value-=1.5f*min(0.f,bottom+air)*min(0.f,bottom+air);
     if(freeBlade)value-=1.75f*(border-bottomRow-1)*(border-bottomRow-1)+nearest*1.6f;
     else if(raised)value-=.52f*(border-1)*(border-1);
     if(value>best){solution=a;best=value;}
   };
   score(previous);score({});
   for(int k=-4;k<=4;k++)for(int m=-1;m<=1;m++)for(int j=-1;j<=1;j++)
     score({m*33.f,j*33.f,k*17.f});
   if(freeBlade)for(int k=-4;k<=4;k++)for(int m=-4;m<=4;m++)for(int j=-2;j<=2;j++)
     score({m*32.f,j*32.f,k*32.f});
   for(float step:{16.f,8.f}){
     V a=solution;
     for(int k=-1;k<=1;k++)for(int m=-1;m<=1;m++)for(int j=-1;j<=1;j++)
       score(a+V{m*step,j*step,k*step});
   }
   previous=solution;
   Rotation spin(solution);
   for(int i=0;i<data.samples;i++)if(data.part[data.bind[i].index[0]]==2){
     V p=base[i]-socket;
     base[i]=socket+spin(p);
     if(i<n)initial[i]=base[i]-(socket+p);
   }
 }
 void graph(){
   for(int i=0;i<n;i++){
     vector<pair<float,int>> near;
     auto& edges=links[i];edges.clear();
     for(int j=0;j<n;j++)if(j!=i){
       const V a=base[i]-base[j];
       const int x=data.part[i],y=data.part[j];
       if(x==y)near.push_back({a.sq(),j});
       else if((!x||!y)&&a.sq()<31)edges.push_back({j,2.2f,a});
     }
     const int k=min<int>(near.size(),5);
     partial_sort(near.begin(),near.begin()+k,near.end());
     for(int m=0;m<k;m++){
       const auto [d,j]=near[m];
       edges.push_back({j,clamp(22.f/(d+5),.18f,1.5f),base[i]-base[j]});
     }
   }
 }
 void project(){
   for(int j:used)ids[j]=0;
   used.clear();border.clear();
   for(int i=0;i<data.samples;i++){
     const Bind& b=data.bind[i];
     V step;
     for(int k=0;k<4;k++)step=step+delta[b.index[k]]*b.weight[k];
     V p=pos[i]=base[i]+step*(free[i]/255);
     int x=floorf(p.x)+64,y=floorf(p.y)+32;
     if(x<2||x>=126||y<2||y>=126)continue;
     int slot=x+y*stride;
     if(!ids[slot])used.push_back(slot);
     else if(pos[ids[slot]-1].z>p.z)continue;
     ids[slot]=i+1;
   }
   // Ignore isolated holes between surface samples. Estimate the outer
   // ink edge just outside the skinned surface at the native dot size.
   for(int slot:used){
     const int i=ids[slot]-1;
     V normal;
     for(int d:adj)if(!ids[slot+d]&&!ids[slot+2*d]){
       normal.x+=d==1?1:d==-1?-1:0;normal.y+=d==stride?1:d==-stride?-1:0;
     }
     if(normal.sq()==0)continue;
     V p=pos[i];p.z=0;
     border.push_back({p+normal.limit(1)*edgeWidth,i});
   }
 }
 void attract(int i,V force,float w){
    const auto& a=data.bind[i];
    w*=free[i];
    for(int k=0;k<4;k++){
      int j=a.index[k];float b=w*(a.weight[k]/255.f);
      mass[j]+=b;goal[j]=goal[j]+(delta[j]+force)*b;
    }
 }
 // Project the fitted controls back onto their anatomical constraints.
 // In particular, never let an occluding arm deform the eyes or cheeks.
 void constrain(){
   array<V,9> centre{},move{};
   int count[9]={};
   for(int i=0;i<n;i++){
     int g=data.rigid[i];centre[g]=centre[g]+base[i];move[g]=move[g]+delta[i];count[g]++;
   }
   for(int i=0;i<9;i++)if(count[i]){
     centre[i]=centre[i]*(1.f/count[i]);move[i]=move[i]*(1.f/count[i]);
   }
   V head=move[1].limit(10.f);
   V trunk=move[0].limit(9.f);
   for(int i=0;i<n;i++){
     int g=data.rigid[i];
     if(g==1)delta[i]=head+(delta[i]-head).limit(4.2f);
     else if(g==0)delta[i]=trunk+(delta[i]-trunk).limit(6.f);
     else if(g>=3&&g<=6){
       // Keep the palm round even when it crosses the face or abdomen.
       const V centre=trunk+(move[g]-trunk).limit(6.2f);
       delta[i]=centre+(delta[i]-centre).limit(g<=4?.95f:2.2f);
     }
   }
   for(int g:{2,7,8}){
     const V shift=g==2?trunk:head;
     const V pivot=centre[g==2?0:1];
     int root=-1;
     for(int i=0;i<n;i++)if(data.rigid[i]==g&&(root<0||(base[i]-pivot).sq()<(base[root]-pivot).sq()))root=i;
     if(root<0)continue;
     V socket=g==2?this->socket:base[root],axis=centre[g]-socket;
     float length=sqrtf(axis.sq());
     if(length<1)continue;
     const auto cross=[](V a,V b)->V{return {a.y*b.z-b.y*a.z,a.z*b.x-b.z*a.x,a.x*b.y-b.x*a.y};};
     V goal=axis+(move[g]-shift).limit(length*.88f);
     V a=axis*(1/length),b=goal*(1/sqrtf(goal.sq()));
     V normal=cross(a,b);
     float scale=clamp(sqrtf(goal.sq())/length,g==2?.68f:.8f,1.2f);
     for(int i=0;i<n;i++)if(data.rigid[i]==g){
       V p=base[i]-socket;
       V rotated=p+cross(normal,p)+cross(normal,cross(normal,p))*(1/(1+a.dot(b)));
       V rod=shift+rotated*scale-p;
       float radius=g==2?clamp(.22f*sqrtf(p.sq()),.5f,4.2f):3.6f;
       delta[i]=rod+(delta[i]-rod).limit(radius);
     }
   }
 }
 // Match visible pigment, even when it moves inside a stationary outline.
 // Recompute visibility on every pass. Assign each source dot to at most
 // one cheek or cap, and reject occlusions and distant eyes/ink.
 void landmarks(float ground){
   V centres[5]={},targets[5]={};
   int area[5]={},size[5]={};
   for(int k:used){
     int j=ids[k]-1,label=data.landmark[j];
     if(!label)continue;
     centres[label]=centres[label]+pos[j];area[label]++;
   }
   for(int a=1;a<=4;a++)if(area[a]){
     centres[a]=centres[a]*(1.f/area[a]);centres[a].z=0;
   }
   for(int k=0;k<2;k++)for(V p:colour[k]){
     p.y+=ground;
     int pick=0;
     float best=k?80.f:124.f;
     for(int a=k*2+1;a<=k*2+2;a++)if(area[a]>=2){
       float d=(p-centres[a]).sq();
       if(d<best){best=d;pick=a;}
     }
     if(pick){targets[pick]=targets[pick]+p;size[pick]++;}
   }
   for(int a=1;a<=4;a++)if(size[a]>=3){
     V gap=targets[a]*(1.f/size[a])-centres[a];
     const int part=a<=2?1:a==3?7:8;
     const float weight=min(1.f,min(area[a],size[a])*.145f)*(a<=2?.95f:2.5f);
     for(int i=0;i<n;i++)if(data.rigid[i]==part){
       mass[i]+=weight;
       goal[i]=goal[i]+(delta[i]+gap.limit(2.4f))*weight;
     }
   }
 }
 void step(int iteration,float ground){
   for(int i=0;i<n;i++){mass[i]=.022f;goal[i]=V();}
   // Symmetric closest correspondences. Neither a disappearing contour nor
   // a large, newly visible ear can be handled by a one-sided distance.
   vector<float> dist(ref.size(),1e7);
   vector<int> partner(ref.size(),0);
   for(int i=0;i<(int)border.size();i++){
     const auto& b=border[i];float best=1e7;int pick=0;
     for(int j=0;j<(int)ref.size();j++){
       V r=ref[j]-b.p;float dd=r.x*r.x+r.y*r.y;
       if(dd<best){best=dd;pick=j;}
       if(dd<dist[j]){dist[j]=dd;partner[j]=i;}
     }
     attract(b.i,(ref[pick]-b.p).limit(6),min(1.8f,1+best*.11f));
   }
   for(int j=0;j<(int)ref.size();j++){
     const auto& b=border[partner[j]];
     attract(b.i,(ref[j]-b.p).limit(6),min(3.3f,1.4f+dist[j]*.14f));
   }
   landmarks(ground);
   // Solve for the 3D displacements. Depth is unconstrained by the image
   // and is recovered from the original link lengths and adjacent nodes.
   float smooth=iteration<4?1.6f:iteration<10?.74f:.33f;
   for(int pass=0;pass<4;pass++)for(int k=0;k<n;k++){
     int i=pass%2?n-1-k:k;
     V f=goal[i];float sum=mass[i];
     for(auto& edge:links[i]){
        V a=edge.rest,b=a+delta[i]-delta[edge.j];
        float w=edge.stiffness*smooth;
        float len=sqrtf((a.sq()+.01f)/(b.sq()+.01f));
        const V strain=b*len-a;
        f=f+(delta[edge.j]+strain*.57f)*w;
        sum+=w;
     }
     const V v=f*(1/sum);
     delta[i]=(delta[i]*.24f+v*.76f).limit(data.part[i]==2?15.5f:11.8f);
   }
 }
 // Evaluate a candidate by re-skinning the sparse visible surface. This is
 // only a guide for pose selection: final validation uses the WebGL passes.
 float loss(const View& view,const Points& pts,const Transform* camera,const vector<uint16_t>& target,int pitch,Heading h,V* residual=nullptr){
   byte_t predicted[grid]={},drawn[grid]={};
   int bottom=127;
   for(int s:target){drawn[s&16383]=1;bottom=min(bottom,((s>>7)&127)-32);}
   float lo=100;
   V eye;int ne=0;
   for(int i=0;i<n;i++)if(data.rigid[i]==1){eye=eye+delta[i];ne++;}
   eye=eye*(1.f/max(1,ne));
   for(int i=0;i<data.samples;i++){
     const auto& b=data.bind[i];
     int g=data.rigid[b.index[0]];
     V p=pts[i],step;
     if(g==1||g>=7)p=camera[g==1?0:g-6].apply(p);
     p=h.apply(p);
     for(int k=0;k<4;k++)step=step+delta[b.index[k]]*b.weight[k];
     step=step*(1.f/255);
     if(g==1)step=step*.65f+eye*.35f;
     p=p+step*free[i];
     p.y=max(-air,p.y);
     pos[i]=view.to(p);
     lo=min(lo,pos[i].y);
   }
   const int shift=pitch&&!residual?bottom+1-int(floorf(lo)):0;
   int common=0,total=0;
   for(auto p:pos){
     int slot=origin+int(floorf(p.x))+stride*(int(floorf(p.y))+shift);
     if(slot<=stride||slot>=grid-stride)continue;
     if(!predicted[slot]){predicted[slot]=1;common+=drawn[slot];total++;}
     for(int d:adj)if(!predicted[slot+d]){predicted[slot+d]=1;common+=drawn[slot+d];total++;}
   }
   if(residual){
     V source,actor;
     for(int j=0;j<grid;j++){
       const V p{j%stride-63.5f,j/stride-31.5f};
       if(drawn[j])source=source+p;
       if(predicted[j])actor=actor+p;
     }
     *residual=source*(1.f/target.size())-actor*(1.f/total);
   }
   return 1-2.f*common/(total+target.size());
 }
 Points run(const View& view,const Points& pts,V root,const Transform* camera,const vector<uint16_t>& target,int iterations,int pitch,Heading h){
   fill(delta.begin(),delta.end(),V());
   float minY=100;
   for(int i=0;i<data.samples;i++){
     int g=data.rigid[data.bind[i].index[0]];
     V p=pts[i];
     if(g==1||g>=7)p=camera[g==1?0:g-6].apply(p);
     p=h.apply(p);
     const float a=clamp((p.y+air)/3.16f,0.f,1.f);
     free[i]=a*a*(3-2*a);
     base[i]=view.to(p);minY=min(minY,base[i].y);
   }
   // Cel pivot is the bottom of the drawing. For raised cameras the field
   // pivot is the centre between the feet. Leave the actual footprint there.
   int bottom=127;
   for(int s:target)bottom=min(bottom,((s>>7)&127)-32);
   bottomRow=bottom;
   const float pivot=pitch?bottom:0;
   float ground=pitch?min(0.f,minY-.9f)-pivot:0;
   bool mask[grid]={};ref.clear();
   for(auto& p:colour)p.clear();
   for(int slot:target)mask[slot&16383]=true;
   for(int slot:target){
     if(slot>>14)colour[(slot>>14)-1].push_back({float(slot%stride)-63.5f,float((slot>>7)&127)-31.5f});
     slot&=16383;
     if(slot<stride||slot>=grid-stride)continue;
     for(int d:adj)if(!mask[slot+d]){
        ref.push_back({float(slot%stride)-63.5f,float(slot/stride)-31.5f+ground});break;
     }
   }
   // A centroid seed gives both sides of a displacement the same
   // correspondences even when the two silhouettes barely overlap.
   edgeWidth=.88f-.004f*pitch;
   project();
   V centre,draw;
   for(int i:used)centre=centre+V{float(i%stride)-63.5f,float(i/stride)-31.5f};
   for(int s:target)draw=draw+V{float(s%stride)-63.5f,float((s/stride)&127)-31.5f+ground};
   V shift=(draw*(1.f/target.size())-centre*(1.f/used.size())).limit(8);
   socket=view.to(h.apply(root));
   V alignment=alignMass(target,shift,ground,pitch!=0);
   if(freeBlade){
     endPoint={};
     int points=0;
     for(int k:target){
       int y=(k/stride&127)-32;
       if(y>bottomRow+5)continue;
       endPoint=endPoint+V{float(k%stride)-63.5f,y+.5f};
       points++;
     }
     endPoint=endPoint*(1.f/points);
     // A long narrow lower extremity belongs to the blade. Estimate
     // its socket from the first wide cross-section of the torso.
     alignment.y=clamp(bottomRow+stem+4.f-socket.y,-14.f,10.f);
     // On a steep descent the narrow blade is seen edge-on between
     // the hind feet. It spans almost the entire distance to the socket.
     if(diving&&air>10&&stem>=14&&fabsf(endPoint.x-socket.x)<9){
       alignment.y=clamp(bottomRow+34.f-socket.y,-14.f,10.f);
     }
     if(!pitch)alignment.y=clamp(alignment.y,-air,air);
   }
   aimBlade(target,alignment,view,pitch!=0);
   if(!pitch&&air>0)shift.y=clamp(freeBlade?alignment.y:shift.y,-air,air);
   if(pitch){
     float low=0;
     for(auto p:base)low=min(low,p.y-.95f);
     float y=freeBlade?-alignment.y:(low-pivot)*.6f-alignment.y*.4f;
     for(auto& p:ref)p.y+=y-ground;
     ground=y;
     shift.y=clamp(alignment.y+ground,-7.f,7.f);
   }
   shift.x=.3f*shift.x+.7f*alignment.x;
   graph();
   for(auto& p:delta)p=shift*.80f;
   for(int i=0;i<iterations;i++){
     project();
     if(pitch&&i%3==2){
       float low=0;
       for(auto p:pos)low=min(low,p.y-.95f);
       float dy=clamp(low-ground-pivot,-1.4f,1.4f)*.76f;
       ground+=dy;
       for(auto& p:ref)p.y+=dy;
     }
     step(i,ground);if(i%4==3||i+1==iterations)constrain();
   }
   // Keep both extremities within the same native render window without
   // translating the actor. The runtime assigns this row to the real origin.
   float hi=-100,lo=100;
   for(auto p:pos){lo=min(lo,p.y);hi=max(hi,p.y);}
   row=clamp(52.f+.5f*(hi+lo),35.f,84.f);
   for(int i=0;i<n;i++)delta[i]=view.from(delta[i]+initial[i]);
   return delta;
 }
};
int main(int argc,char** argv){
 if(argc<3)return 1;
 const string path=argv[1];int steps=stoi(argv[2]);
 Data data(path);
 ofstream output(path+"/controls.bin",ios::binary);
 ofstream turns(path+"/heading.bin",ios::binary);
 const int views=argc>3?stoi(argv[3]):3;
 for(int tier=0;tier<views;tier++){
   array<V,8> originError{};
   int offset=0,index=0;
   for(int count:data.lengths){
     auto solve=[&](int d,const Cels& cells){
       Fit fit(data);
       int pitch=tier==3?0:tier*30;
       const View view(d,pitch);
       vector<Points> frames;
       vector<float> angles;
       const auto flight=[index](int j)->float{
         if(index==2&&j>5&&j<19)return 12.64f*sinf(M_PI*(j/25.f-.20909f)/.53636f);
         if(index==6&&j>=6&&j<=23)return min(19,5*(j-5));
         if((index==7||index==11)&&j<11)return min(19,5*(11-j));
         return 0;
       };
       auto headings=Guide{data,view,pitch!=0}.solve(cells,offset,index);
       for(int j=0;j<count;j++){
         Heading h=headings[j];
         fit.air=flight(j);
         auto camera=data.cameras[offset+j].data()+(pitch/30*8+d)*3;
         const Points& pts=data.pose[offset+j];
         V root=data.socket[offset+j];
         V prior=fit.previous;
         Points choice=fit.run(view,pts,root,camera,cells[j],steps,pitch,h);
         float bestRow=fit.row;V tail=fit.previous;
         bool turn=(index==2&&j>=4&&j<=22)||(index==6&&j>=5&&j<=25);
         if(turn||(index==10&&j>=8&&j<=17)){
           // Only explore neighbouring rotations if the base skeleton has
           // a poor match. Keep the authored trajectory and impact clock.
           float best=fit.loss(view,pts,camera,cells[j],pitch,h);
           if(best>.082f){
             const Heading base=h;
             for(auto tweak:{V{0,-24,0},V{0,24,0},V{-24,0,0},V{24,0,0},V{-15,-17,0},V{15,17,0},V{-15,17,0},V{15,-17,0}}){
               if(!turn&&tweak.y)continue;
               Heading other(base.yaw+tweak.x,base.tilt+tweak.y);
               if(fabsf(other.yaw)>48||fabsf(other.tilt)>62)continue;
               other.floor(pts);
               fit.previous=prior;
               Points trial=fit.run(view,pts,root,camera,cells[j],steps,pitch,other);
               float cost=fit.loss(view,pts,camera,cells[j],pitch,other)+.000016f*tweak.sq();
               if(cost<best){
                 best=cost;choice=std::move(trial);h=other;
                 bestRow=fit.row;tail=fit.previous;
               }
             }
           }
         }
         fit.previous=tail;
         frames.push_back(std::move(choice));
         angles.insert(angles.end(),{h.yaw,h.tilt,h.lift,bestRow});

       }
       // Constrain the correction path, rather than low-pass filtering the
       // authored spin. Solve the surface again at the accepted angles so
       // the skin cannot undo that change by stretching in the other direction.
       if(index==2||index==6||index==10){
         Points guide;
         for(int j=0;j<count;j++)guide.push_back({angles[4*j],angles[4*j+1],0});
         const auto raw=guide;
         for(int pass=0;pass<10;pass++){
           for(int k=1;k<count-1;k++){
             int j=pass%2?k:count-1-k;
             V l=guide[j-1],r=guide[j+1],mid=(l+r)*.5f;
             V next=raw[j]*.58f+mid*.42f;
             next=mid+(next-mid).limit(8);
             next=l+(next-l).limit(17);
             guide[j]=r+(next-r).limit(17);
           }
         }
         fit.previous={};
         for(int j=0;j<count;j++){
           Heading h(guide[j].x,guide[j].y);
           h.floor(data.pose[offset+j]);
           fit.air=flight(j);
           auto camera=data.cameras[offset+j].data()+(pitch/30*8+d)*3;
           frames[j]=fit.run(view,data.pose[offset+j],data.socket[offset+j],camera,cells[j],steps,pitch,h);
           angles[4*j]=h.yaw;angles[4*j+1]=h.tilt;angles[4*j+2]=h.lift;angles[4*j+3]=fit.row;
         }
       }
       // The blade can pass through the viewing axis, disappear behind
       // the rump and reappear below it. A local rotation cannot recover
       // this correspondence. Test the opposite arc, with the same joint
       // pivot and ground constraint, only for these low silhouettes.
       if(index==2||index==6||index==7||index==10||index==11){
         Fit alternate(data);
         alternate.freeBlade=true;
         alternate.diving=index==7||index==11;
         for(int j=0;j<count;j++){
           if(!pitch&&flight(j)<=0)continue;
           int bottom=127,rows[128]={};
           for(int s:cells[j]){
             const int y=(s>>7)&127;
             bottom=min(bottom,y-32);
             rows[y]++;
           }
           if(bottom>=-2)continue;
           int wide=bottom+32;
           while(wide<128&&rows[wide]<17)wide++;
           alternate.stem=wide-32-bottom;
           if(alternate.stem<10||wide==128)continue;
           Heading h(angles[j*4],angles[j*4+1]);
           h.lift=angles[j*4+2];
           const auto& p=data.pose[offset+j];
           auto camera=data.cameras[offset+j].data()+(pitch/30*8+d)*3;
           alternate.air=flight(j);
           float best=1;
           for(float lift:{0.f,4.f,-4.f,8.f,-8.f}){
             // The flight arc belongs to the player. Only redistribute
             // the clearance within that arc, never lift a planted foot.
             if(fabsf(lift)>alternate.air||(alternate.diving&&lift))continue;
             Heading candidate=h;
             candidate.lift+=lift;
             alternate.previous={};
             auto trial=alternate.run(view,p,data.socket[offset+j],camera,cells[j],steps,pitch,candidate);
             const float cost=alternate.loss(view,p,camera,cells[j],pitch,candidate)+.00028f*lift*lift;
             if(!lift){
               alternate.delta=frames[j];
               best=alternate.loss(view,p,camera,cells[j],pitch,h)-.018f;
             }
             if(cost<best){
               best=cost;
               frames[j]=std::move(trial);
               angles[j*4+2]=candidate.lift;
               angles[j*4+3]=alternate.row;
             }
           }
         }
       }
       // Fit the *change* in the projected centre of mass. The sheet
       // bottom and the perspective footprint have a constant difference
       // at rest. Retain that difference, not a different pivot every cel.
       Points errors(count);
       for(int j=0;j<count;j++){
         Heading h(angles[4*j],angles[4*j+1]);h.lift=angles[4*j+2];
         fit.delta=frames[j];fit.air=flight(j);
         auto& pts=data.pose[offset+j];
         auto cam=data.cameras[offset+j].data()+(pitch/30*8+d)*3;
         for(int k=0;k<data.samples;k++){
           const int g=data.rigid[data.bind[k].index[0]];
           V p=pts[k];
           if(g==1||g>=7)p=cam[g==1?0:g-6].apply(p);
           const float a=clamp((h.apply(p).y+fit.air)/3.16f,0.f,1.f);
           fit.free[k]=a*a*(3-2*a);
         }
         fit.loss(view,pts,cam,cells[j],pitch,h,&errors[j]);
       }
       if(index==0){
         for(auto p:errors)originError[d]=originError[d]+p*(1.f/count);
       }
       // Regularised velocity fit with a weak positional term and a
       // curvature penalty. Solve symmetrically so contacts stay on beat.
       Points path(count);
       for(int pass=0;pass<16;pass++)for(int k=0;k<count;k++){
         int i=pass%2?k:count-1-k;
         V target=(errors[i]-originError[d])*.45f;
         float weight=.54f;
         for(int j:{i-1,i+1})if(j>=0&&j<count){
           target=target+path[j]+errors[i]-errors[j];
           weight+=1;
         }
         if(i>0&&i+1<count){
           target=target+(path[i-1]+path[i+1])*.20f;
           weight+=.40f;
         }
         path[i]=(target*(1/weight)).limit(index==0?.9f:flight(i)>0?6.5f:pitch?3.8f:2.4f);
       }
       for(int j=0;j<count;j++){
         // The shader tapers this displacement to zero at each pad.
         V drift=view.from(path[j]);
         for(auto& v:frames[j])v=v+drift;
       }
       return make_pair(std::move(angles),std::move(frames));
     };
     for(int d=0;d<8;d+=4){
       vector<future<pair<vector<float>,vector<Points>>>> jobs;
       for(int k=0;k<4;k++){
         Cels cells(count);
         for(auto& target:cells){
           target.resize(getInt(data.refs));readN(data.refs,target.data(),target.size());
         }
         jobs.push_back(async(launch::async,solve,d+k,std::move(cells)));
       }
       for(auto& job:jobs){
       const auto [angles,frames]=job.get();
       turns.write((char*)angles.data(),count*4*sizeof(float));
       for(int j=0;j<count;j++)for(int i=0;i<data.groups;i++){
         V v=frames[j][i];
         V around=frames[max(0,j-1)][i]+frames[min(count-1,j+1)][i];
         // A dive can reverse the whole tail through the viewing axis.
         // Its tip then moves by two blade lengths relative to the rig.
         const bool dive=data.part[i]==2&&(index==7||index==11);
         float w=dive?.035f:index==2||index==6||index==10?.065f:index==0?.24f:.11f;
         V a=v*(1-2*w)+around*w;
         float quant=dive?1.5f:data.part[i]==2?3.f:8.f;
         for(float f:{a.x,a.y,a.z})output.put((int8_t)roundf(clamp(f*quant,-127.f,127.f)));
       }
       }
     }
     offset+=count;index++;
     fprintf(stderr,"%d %d\n",tier,offset);
   }
 }
}
