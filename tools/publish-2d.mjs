// Build the standalone 2D edition web site and publish it under gh-pages/2d/
// without touching the root 3D edition on gh-pages.
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const root=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();
execFileSync('git',['fetch','origin','gh-pages'],{cwd:root,stdio:'inherit'});
const previous=execFileSync('git',['rev-parse','origin/gh-pages'],{cwd:root,encoding:'utf8'}).trim();
const temp=mkdtempSync(join(tmpdir(),'poketsoul-2d-web-'));
const work=join(temp,'work'),site=join(work,'2d');
try{
  mkdirSync(work,{recursive:true});
  execFileSync('node',['tools/build.mjs','--web',site,'--2d'],{cwd:root,stdio:'inherit'});
  // Remove redundant nested .nojekyll inside 2d/ (root already has .nojekyll).
  rmSync(join(site,'.nojekyll'),{force:true});
  const git=(...args)=>execFileSync('git',['--git-dir',join(root,'.git'),'--work-tree',work,...args],
    {cwd:work,encoding:'utf8',env:{...process.env,GIT_INDEX_FILE:join(temp,'index')}}).trim();
  const source=git('rev-parse','--short','HEAD');
  // Load existing gh-pages tree intact so root 3D site is 100% preserved.
  git('read-tree',previous);
  git('rm','-rf','--cached','--ignore-unmatch','2d');
  git('add','--all','--force','2d');
  const tree=git('write-tree');
  const commit=git('commit-tree',tree,'-m','Publish 2D edition (/2d/) of '+source+' (preserve root 3D)');
  // Safety checks: verify root 3D index.html is byte-identical and 2d/index.html is valid.
  const prevRootHtml=git('show',previous+':index.html');
  const nextRootHtml=git('show',commit+':index.html');
  if(prevRootHtml!==nextRootHtml)throw new Error('루트 3D index.html 보존 검증 실패');
  if(!git('show',commit+':2d/index.html').startsWith('<!doctype html>'))throw new Error('2D 웹용 2d/index.html 누락');
  git('push','--no-verify','--force-with-lease=refs/heads/gh-pages:'+previous,'origin',commit+':refs/heads/gh-pages');
  console.log('gh-pages/2d',commit.slice(0,7),'←',source,'(루트 3D 보존 검증 완료)');
  console.log('공개 주소: https://dakrdong.github.io/PoketSoul/2d/');
}finally{
  rmSync(temp,{recursive:true});
}
