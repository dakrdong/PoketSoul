// Build the web version and replace the gh-pages branch with it.
// The branch holds generated files only, so it keeps a single commit.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const root=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();
execFileSync('git',['fetch','origin','gh-pages'],{cwd:root,stdio:'inherit'});
const previous=execFileSync('git',['rev-parse','origin/gh-pages'],{cwd:root,encoding:'utf8'}).trim();
const temp=mkdtempSync(join(tmpdir(),'poketsoul-web-')),site=join(temp,'site');
try{
  execFileSync('node',['tools/build.mjs','--web',site],{cwd:root,stdio:'inherit'});
  const git=(...args)=>execFileSync('git',['--git-dir',join(root,'.git'),'--work-tree',site,...args],
    {cwd:site,encoding:'utf8',env:{...process.env,GIT_INDEX_FILE:join(temp,'index')}}).trim();
  const source=git('rev-parse','--short','HEAD');
  git('add','--all','--force','.');
  // Preserve independently published 2d/ edition subtree if present on gh-pages.
  let has2d=false;
  try{git('rev-parse','--verify',previous+':2d');has2d=true;}catch{}
  if(has2d)git('read-tree','--prefix=2d/',previous+':2d');
  const commit=git('commit-tree',git('write-tree'),'-m','Publish web build of '+source);
  // The LFS hook has nothing to do here: Pages needs the files themselves.
  if(!git('show',commit+':index.html').startsWith('<!doctype html>'))throw new Error('웹용 index.html 누락');
  if(has2d&&!git('show',commit+':2d/index.html').startsWith('<!doctype html>'))throw new Error('기존 2d/index.html 보존 실패');
  git('push','--no-verify','--force-with-lease=refs/heads/gh-pages:'+previous,'origin',commit+':refs/heads/gh-pages');
  console.log('gh-pages',commit.slice(0,7),'←',source,has2d?'(2d/ 보존됨)':'');
}finally{
  rmSync(temp,{recursive:true});
}
