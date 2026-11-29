'use strict';
const path=require('node:path');const {runTests}=require('@vscode/test-electron');
const extensionDevelopmentPath=path.resolve(__dirname,'..');const extensionTestsPath=path.join(__dirname,'suite.cjs');const workspace=path.resolve(__dirname,'../../../examples/notes');
runTests({version:'1.95.3',extensionDevelopmentPath,extensionTestsPath,launchArgs:[workspace,'--disable-extensions','--disable-workspace-trust','--no-sandbox']}).catch(e=>{console.error(e);process.exitCode=1;});
