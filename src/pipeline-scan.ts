#!/usr/bin/env node
import { execSync } from "child_process";


export function downloadJar ()  {
    console.log('Downloading pipeline-scan.jar')
    try {
        var downloadJar = `curl -sSO https://downloads.veracode.com/securityscan/pipeline-scan-LATEST.zip`;
        var getDownloadOutput = execSync(downloadJar).toString()
        console.log('pipeline-scan.jar downloaded')
        
    }
    catch(error:any){
        console.log(`Status Code: ${error.status} with '${error.message}'`);
        
    }
    
    try {
        var unzipJar = 'unzip -o pipeline-scan-LATEST.zip'
        const getUnzipOutput = execSync(unzipJar).toString();
        console.log('pipeline_scan.jar unzipped')
    }
    catch(error:any){
        console.log(`Status Code: ${error.status} with '${error.message}'`);
        console.log("Pipeline-scan-LATEST.zip could not be unzipped.")
    }
}

export function runScan (scanCommand:any,parameters:any){
    

    if (parameters.debug == 1 ){
        console.log('---- DEBUG OUTPUT START ----')
        console.log('---- pipeline-scan.ts / runScan() ----')
        console.log('---- Pipeline-scan scan-command: '+scanCommand)
        console.log('---- DEBUG OUTPUT END ----')
    }


    let commandOutput = ''
    try {
        commandOutput = execSync(scanCommand).toString()
    } catch (ex:any){
        console.log("Pipeline-scan command failed.\n"+ex.stdout.toString())
        commandOutput = ex.stdout.toString()
    }
    return commandOutput
}

export function getPolicyFile (scanCommand:any,parameters:any){
    let commandOutput = execSync(scanCommand)

    if (parameters.debug == 1 ){
        console.log('---- DEBUG OUTPUT START ----')
        console.log('---- pipeline-scan.ts / getPolicyFile() ----')
        console.log('---- Pipeline-scan get Policy File command: '+scanCommand)
        console.log('---- Get Policy File Command Output: '+commandOutput)
        console.log('---- DEBUG OUTPUT END ----')
    }

    return commandOutput
  

}