// Estimate facing and the amount of tuck before solving the soft tissue.
// A smooth path through the candidates avoids switching between equivalent
// silhouettes of the same pose. All candidates use the same instant of time.
struct Heading {
  float yaw=0, tilt=0, lift=0;
  V x,y,z;
  Heading(float a=0,float b=0):yaw(a),tilt(b){
    float c=cosf(a*M_PI/180),s=sinf(a*M_PI/180);
    float h=cosf(b*M_PI/180),v=sinf(b*M_PI/180);
    x={c,0,-s};y={s*v,h,c*v};z={s*h,-v,c*h};
  }
  V apply(V p)const{return x*p.x+y*p.y+z*p.z+V{0,lift,0};}
  void floor(const Points& p){
    if(!tilt)return;
    float low=100,was=100;
    for(V a:p){was=min(was,a.y);low=min(low,a.y*y.y+a.z*z.y);}
    lift=was-low;
  }
};
using Cels=vector<vector<uint16_t>>;
struct Guide {
 const Data& data;
 const View& view;
 bool raised;
 struct Choice{Heading turn;float loss;int previous;};
 vector<vector<Choice>> path;
 int gridId[grid]={},stamp=0;
 byte_t mask[grid];
 vector<int> cells;
 // An inverted torso and an upright torso can occupy almost the same
 // pixels. Use visible cheeks and the two black caps to break that tie.
 bool keyed=false;
 vector<float> depth=vector<float>(grid);
 vector<byte_t> labels=vector<byte_t>(grid);
 array<Points,2> marked;
 float pigment(int dx,int dy){
   V sum[5]={};
   int mass[5]={};
   for(int i:cells){
     int k=labels[i];
     if(!k)continue;
     sum[k]=sum[k]+V{i%stride-63.5f+dx,i/stride-31.5f+dy};
     mass[k]++;
   }
   float error=0;
   for(int k=0;k<2;k++){
     int l=2*k+1,r=l+1;
     const auto& target=marked[k];
     const float weight=k?.075f:.12f;
     if(target.size()<3||mass[l]+mass[r]<3){
       if(target.size()>=3||mass[l]+mass[r]>=3)error+=weight*.57f;
       continue;
     }
     float closest[2]={144,144},cost=0;
     for(int i:{l,r})if(mass[i])sum[i]=sum[i]*(1.f/mass[i]);
     for(auto p:target){
       float d=144;
       for(int i:{l,r})if(mass[i]>=2){
         const float q=(p-sum[i]).sq();
         closest[i-l]=min(closest[i-l],q);d=min(d,q);
       }
       cost+=d;
     }
     float reverse=(mass[l]*closest[0]+mass[r]*closest[1])/(mass[l]+mass[r]);
     error+=weight*(.65f*cost/target.size()+.35f*reverse)/144;
   }
   return error;
 }
 float score(Heading& h,const Points& p,int area,V centre,int pivot){
   h.floor(p);
   stamp++;
   float bottom=100;
   cells.clear();
   V sum;
   for(int i=0;i<(int)p.size();i++){
     V a=p[i];
     const V r=view.to(h.apply(a));
     bottom=min(bottom,r.y);
     int key=origin+int(floorf(r.x))+stride*int(floorf(r.y));
     if(key<stride||key>=grid-stride)continue;
     if(keyed&&(gridId[key]!=stamp||r.z>depth[key])){
       depth[key]=r.z;labels[key]=data.landmark[i];
     }
     if(gridId[key]==stamp)continue;
     gridId[key]=stamp;cells.push_back(key);sum=sum+r;
   }
   float dy=raised?max(0.f,.9f-bottom)+pivot:0.f;
   V d=centre-sum*(1.f/cells.size());
   int dx=roundf(clamp(d.x*.87f,-7.f,7.f));
   int y=roundf(dy+clamp((d.y-dy)*.75f,-6.f,6.f));
   int shift=dx+y*stride,overlap=0;
   for(int s:cells)if(s+shift>=0&&s+shift<grid)overlap+=mask[s+shift];
   return 1-2.f*overlap/(area+cells.size())+.0002f*(dx*dx+(y-dy)*(y-dy))
          +(keyed?pigment(dx,y):0);
 }
 vector<Heading> solve(const Cels& ref,int start,int index){
   const int n=ref.size();
   vector<Heading> solution(n);
   if(index<2||index>=12)return solution;
   keyed=index==3||index==4||index==6||index==10;
   for(int i=0;i<n;i++){
     const auto& p=data.pose[start+i];
     bool invert=(index==2&&i>=6&&i<=22)||(index==6&&i>=4&&i<=25)
              ||((index==7||index==11)&&i<=10);
     int yaw=((i==0&&!invert)||i==n-1)?0:invert?4:2;
     int tilt=invert?5:0;
     if(keyed&&i>0&&i<n-1){
       yaw=invert?4:6;
       if(!invert)tilt=0;
     }
     int pivot=127;
     V centre;
     fill_n(mask,grid,0);
     for(auto& g:marked)g.clear();
     for(int s:ref[i]){
       if(keyed&&s>>14)marked[(s>>14)-1].push_back({s%stride-63.5f,((s/stride)&127)-31.5f});
       s&=16383;mask[s]=1;
       pivot=min(pivot,s/stride-32);
       centre=centre+V{float(s%stride)-63.5f,float(s/stride)-31.5f};
     }
     centre=centre*(1.f/ref[i].size());
     path.emplace_back();
     for(int a=-yaw;a<=yaw;a++)for(int b=-tilt;b<=tilt;b++){
       Heading h(a*10,b*11);
       float cost=score(h,p,ref[i].size(),centre,pivot)+(keyed?.00125f:.0019f)*(a*a+b*b);
       float prev=0;
       int choice=0;
       if(i){
         prev=1e9;
         const auto& row=path[i-1];
         for(int k=0;k<int(row.size());k++){
           auto& t=row[k];
           float x=t.turn.yaw-h.yaw,y=t.turn.tilt-h.tilt;
           float value=t.loss+.000032f*(x*x+y*y);
           if(value<prev){choice=k;prev=value;}
         }
       }
       path[i].push_back({h,cost+prev,choice});
     }
   }
   for(int i=n-1,j=0;i>=0;i--){
     auto& c=path[i][j];
     solution[i]=c.turn;j=c.previous;
   }
   const auto raw=solution;
   for(int i=0;i<n-1;i++){
     auto a=raw[max(0,i-1)],b=raw[i],c=raw[i+1];
     solution[i]=Heading(.20f*(a.yaw+c.yaw)+.60f*b.yaw,.20f*(a.tilt+c.tilt)+.60f*b.tilt);
     solution[i].floor(data.pose[start+i]);
   }
   return solution;
 }
};
