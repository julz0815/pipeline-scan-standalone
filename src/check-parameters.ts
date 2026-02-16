import { runScan, getPolicyFile } from './pipeline-scan'
import * as auth from './auth'
//import { calculateAuthorizationHeader } from './veracode-hmac'
import { ProxyAgent } from 'undici';

export async function checkParameters (parameters:any):Promise<string>  {

    // Helper function to build Java command with proxy settings
    function buildJavaCommand(baseCommand: string): string {
        const proxyHost = process.env.PROXY_HOST;
        const proxyPort = process.env.PROXY_PORT;
        const proxyUser = process.env.PROXY_USER;
        const proxyPass = process.env.PROXY_PASS;

        if (parameters.debug == 1) {
            console.log('---- DEBUG OUTPUT START ----')
            console.log('---- check-parameters.ts / buildJavaCommand() - proxy settings ----')
            console.log('---- Proxy Host: ' + proxyHost)
            console.log('---- Proxy Port: ' + proxyPort)
            console.log('---- Proxy User: ' + (proxyUser || 'Not set'))
            console.log('---- DEBUG OUTPUT END ----')
        }
        
        if (proxyHost && proxyPort) {
            let proxyArgs = ` -Dhttp.proxyHost=${proxyHost} -Dhttp.proxyPort=${proxyPort}`;
            
            // Add HTTPS proxy settings (same as HTTP for most cases)
            proxyArgs += ` -Dhttps.proxyHost=${proxyHost} -Dhttps.proxyPort=${proxyPort}`;
            
            // Add authentication if provided
            if (proxyUser && proxyPass) {
                proxyArgs += ` -Dhttp.proxyUser=${proxyUser} -Dhttp.proxyPassword=${proxyPass}`;
                proxyArgs += ` -Dhttps.proxyUser=${proxyUser} -Dhttps.proxyPassword=${proxyPass}`;
            }
            
            if (parameters.debug == 1) {
                console.log('---- DEBUG OUTPUT START ----')
                console.log('---- check-parameters.ts / buildJavaCommand() - proxy settings ----')
                console.log('---- Proxy Host: ' + proxyHost)
                console.log('---- Proxy Port: ' + proxyPort)
                console.log('---- Proxy User: ' + (proxyUser || 'Not set'))
                console.log('---- DEBUG OUTPUT END ----')
            }
            
            return baseCommand.replace('java -jar', `java${proxyArgs} -jar`);
        }
        
        return baseCommand;
    }

    if (parameters.debug == 1 ){
        console.log('---- DEBUG OUTPUT START ----')
        console.log('---- check-parameters.ts / checkParameters() ----')
        console.log('---- '+JSON.stringify(parameters))
        console.log('---- DEBUG OUTPUT END ----')
    }

    let scanCommand:string = buildJavaCommand('java -jar pipeline-scan.jar -vid '+parameters.vid+' -vkey '+parameters.vkey)
    let policyCommand:string = ""

    if ( parameters.veracode_policy_name !="" ){
        console.log('Veracode Policy evaluation is required')
        console.log('Check the region to select the correct platform')
        if ( parameters.vid.startsWith('vera01ei-') ){
            var apiUrl = 'api.veracode.eu'
            var cleanedID = parameters.vid?.replace('vera01ei-','') ?? '';
            var cleanedKEY = parameters.vkey?.replace('vera01es-','') ?? '';
            console.log('Region: EU')
        }
        else {
            var apiUrl = 'api.veracode.com'
            var cleanedID = parameters.vid
            var cleanedKEY = parameters.vkey
            console.log('Region: US')
        }
        console.log('Check whether a built-in or a custom policy is required')

        
        const uriPath = '/appsec/v1/policies'
        const queryparams = '?name='+encodeURIComponent(parameters.veracode_policy_name)
        const path = uriPath+queryparams
        const appUrl = apiUrl+uriPath+queryparams
        //const headers = {'Authorization':auth.generateHeader(appUrl, 'GET', apiUrl, cleanedID, cleanedKEY)}

        console.log('---- DEBUG OUTPUT START ----')
        console.log('---- check-parameters.ts / checkParameters() - if veracode_policy_name is set - show parameters ----')
        console.log('---- Response Data ----')
        console.log('---- URI Path: '+uriPath)
        console.log('---- Query Params: '+queryparams)
        console.log('---- Path: '+path)
        console.log('---- App Url: '+appUrl)
        console.log('---- DEBUG OUTPUT END ----')


//        try {
            // Check if proxy environment variables are set
            const hasProxy = process.env.http_proxy || process.env.HTTP_PROXY || 
                           process.env.https_proxy || process.env.HTTPS_PROXY;
            
            if (parameters.debug == 1) {
                console.log('---- DEBUG OUTPUT START ----')
                console.log('---- check-parameters.ts / checkParameters() - proxy detection ----')
                console.log('---- Proxy detected: ' + (hasProxy ? 'Yes' : 'No'))
                if (hasProxy) {
                    console.log('---- HTTP_PROXY: ' + (process.env.http_proxy || process.env.HTTP_PROXY || 'Not set'))
                    console.log('---- HTTPS_PROXY: ' + (process.env.https_proxy || process.env.HTTPS_PROXY || 'Not set'))
                }
                console.log('---- DEBUG OUTPUT END ----')
            }
            
            const fetchOptions: any = {
                method: 'GET',
                headers: {
                    'Authorization': auth.generateHeader(path, 'GET', apiUrl, cleanedID, cleanedKEY),
                }
            };
            
            // Only use autoSelectFamily when no proxy is configured
            if (!hasProxy) {
                fetchOptions.autoSelectFamily = true;
                if (parameters.debug == 1) {
                    console.log('---- DEBUG OUTPUT START ----')
                    console.log('---- check-parameters.ts / checkParameters() - using autoSelectFamily ----')
                    console.log('---- autoSelectFamily: true (no proxy detected)')
                    console.log('---- DEBUG OUTPUT END ----')
                }
            } else {
                if (parameters.debug == 1) {
                    console.log('---- DEBUG OUTPUT START ----')
                    console.log('---- check-parameters.ts / checkParameters() - proxy detected, skipping autoSelectFamily ----')
                    console.log('---- autoSelectFamily: false (proxy detected)')
                    console.log('---- DEBUG OUTPUT END ----')
                }
            }
            
            // Add timeout to prevent connection hangs
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 seconds
            
            const proxyHost = process.env.PROXY_HOST;
            const proxyPort = process.env.PROXY_PORT;
            const proxyUser = process.env.PROXY_USER;
            const proxyPass = process.env.PROXY_PASS;

            let agent;
            if (proxyHost && proxyPort) {
                let proxyUrl = `http://${proxyHost}:${proxyPort}`;
                if (proxyUser && proxyPass) {
                    proxyUrl = `http://${encodeURIComponent(proxyUser)}:${encodeURIComponent(proxyPass)}@${proxyHost}:${proxyPort}`;
                }
                agent = new ProxyAgent(proxyUrl);
                
                if (parameters.debug == 1) {
                    console.log('---- DEBUG OUTPUT START ----')
                    console.log('---- check-parameters.ts / checkParameters() - proxy agent configuration ----')
                    console.log('---- Proxy Host: ' + proxyHost)
                    console.log('---- Proxy Port: ' + proxyPort)
                    console.log('---- Proxy User: ' + (proxyUser || 'Not set'))
                    console.log('---- Proxy Pass: ' + (proxyPass ? 'Set' : 'Not set'))
                    console.log('---- Proxy URL: ' + (proxyUser && proxyPass ? 'http://[USER]:[PASS]@' + proxyHost + ':' + proxyPort : proxyUrl))
                    console.log('---- Agent Created: ' + (agent ? 'Yes' : 'No'))
                    console.log('---- Agent Type: ' + agent.constructor.name)
                    console.log('---- DEBUG OUTPUT END ----')
                }
            }
            
            // Debug fetch configuration before making the request
            if (parameters.debug == 1) {
                console.log('---- DEBUG OUTPUT START ----')
                console.log('---- check-parameters.ts / checkParameters() - fetch configuration ----')
                console.log('---- Fetch URL: https://' + apiUrl + uriPath + queryparams)
                console.log('---- Target Host: ' + apiUrl)
                console.log('---- Fetch Method: ' + fetchOptions.method)
                console.log('---- Fetch Headers: ' + JSON.stringify(fetchOptions.headers))
                console.log('---- AutoSelectFamily: ' + (fetchOptions.autoSelectFamily ? 'true' : 'false'))
                console.log('---- Dispatcher Used: ' + (agent ? 'Yes' : 'No'))
                console.log('---- Timeout: 60 seconds')
                if (agent) {
                    console.log('---- Connection will go through proxy')
                } else {
                    console.log('---- Connection will go directly to target')
                }
                console.log('---- DEBUG OUTPUT END ----')
            }
            
            try {
                const response = await fetch('https://'+apiUrl+uriPath+queryparams, {
                    ...fetchOptions,
                    signal: controller.signal,
                    ...(agent && { dispatcher: agent })
                });
                
                clearTimeout(timeoutId);
                
                // Close the proxy agent to free up resources
                if (agent) {
                    await agent.close();
                }
                
                if (parameters.debug == 1 ){
                    console.log('---- DEBUG OUTPUT START ----')
                    console.log('---- check-parameters.ts / checkParameters() - fetch response details ----')
                    console.log('---- Response Status: ' + response.status)
                    console.log('---- Response Status Text: ' + response.statusText)
                    console.log('---- Response URL: ' + response.url)
                    console.log('---- Response Headers: ' + JSON.stringify(Object.fromEntries(response.headers.entries())))
                    console.log('---- Response OK: ' + response.ok)
                    console.log('---- Response Type: ' + response.type)
                    console.log('---- DEBUG OUTPUT END ----')
                }
                
                const responseData = await response.json();
                
                if (parameters.debug == 1 ){
                    console.log('---- DEBUG OUTPUT START ----')
                    console.log('---- check-parameters.ts / checkParameters() - find the policy via API----')
                    console.log('---- Response Data ----')
                    console.log(JSON.stringify(responseData))
                    console.log('---- DEBUG OUTPUT END ----')
                }

                if ( responseData.page.total_elements != '0' ){

                    if ( responseData._embedded.policy_versions[0].type == 'BUILTIN' ){
                        console.log('Built-in Policy is required')
                        console.log('Setting policy to '+parameters.veracode_policy_name)
                        scanCommand += ' --policy_name "'+parameters.veracode_policy_name+'"'
                    }
                    else if ( responseData._embedded.policy_versions[0].type == 'CUSTOMER' ){
                        console.log('Custom Policy is required')
                        console.log('Downloading custom policy file and setting policy to '+parameters.veracode_policy_name)


                        policyCommand = buildJavaCommand('java -jar pipeline-scan.jar -vid '+parameters.vid+' -vkey '+parameters.vkey+' --request_policy "'+parameters.veracode_policy_name+'"')
                        const policyDownloadOutput = await getPolicyFile(policyCommand,parameters)

                        if (parameters.debug == 1 ){
                            console.log('---- DEBUG OUTPUT START ----')
                            console.log('---- check-parameters.ts / checkParameters() - if veracode_policy_name is set and custom policy is required ----')
                            console.log('---- Policy Download command: '+policyCommand)
                            console.log('---- Policy Downlaod Output: '+policyDownloadOutput)
                            console.log('---- DEBUG OUTPUT END ----')
                        }

                        var policyFileName = parameters.veracode_policy_name.replace(/ /gi, "_")
                        console.log('Policy Filen Name: '+policyFileName)
                        scanCommand += " --policy_file "+policyFileName+".json"
                    }
                }
                else if ( responseData.page.total_elements == undefined ){
                    console.log('Something went wrong with fetching the correct policy')
                }
                else {
                    console.log('NO POLICY FOUND - NO POLICY WILL BE USED TO RATE FINDINGS')
                }
            } catch (err: any) {
                clearTimeout(timeoutId);
                
                // Always show error details in debug mode
                if (parameters.debug == 1) {
                    console.log('---- DEBUG OUTPUT START ----')
                    console.log('---- check-parameters.ts / checkParameters() - fetch error details ----')
                    console.log('---- Error Name: ' + err.name)
                    console.log('---- Error Message: ' + err.message)
                    console.log('---- Error Stack: ' + err.stack)
                    console.log('---- Error Code: ' + (err.code || 'Not set'))
                    
                    // Extract nested cause information
                    if (err.cause) {
                        console.log('---- Error Cause Name: ' + err.cause.name)
                        console.log('---- Error Cause Message: ' + err.cause.message)
                        console.log('---- Error Cause Code: ' + (err.cause.code || 'Not set'))
                        console.log('---- Error Cause Stack: ' + err.cause.stack)
                        
                        // Check for additional nested cause
                        if (err.cause.cause) {
                            console.log('---- Error Cause Cause Name: ' + err.cause.cause.name)
                            console.log('---- Error Cause Cause Message: ' + err.cause.cause.message)
                            console.log('---- Error Cause Cause Code: ' + (err.cause.cause.code || 'Not set'))
                        }
                    }
                    
                    // Try to extract any available response information
                    if (err.response) {
                        console.log('---- Response Status: ' + err.response.status)
                        console.log('---- Response Status Text: ' + err.response.statusText)
                        console.log('---- Response URL: ' + err.response.url)
                        try {
                            console.log('---- Response Data: ' + JSON.stringify(err.response, (key, value) => {
                                if (typeof value === 'function' || value === undefined) {
                                    return '[Function or Undefined]';
                                }
                                return value;
                            }))
                        } catch (e) {
                            console.log('---- Response Data: [Error serializing response]')
                        }
                    }
                    
                    // Log the entire error object for debugging
                    try {
                        console.log('---- Full Error Object: ' + JSON.stringify(err, (key, value) => {
                            if (typeof value === 'function' || value === undefined) {
                                return '[Function or Undefined]';
                            }
                            if (key === 'stack') {
                                return value ? value.substring(0, 500) + '...' : '[No stack]';
                            }
                            return value;
                        }, 2))
                    } catch (e) {
                        console.log('---- Full Error Object: [Error serializing error object]')
                    }
                    
                    console.log('---- DEBUG OUTPUT END ----')
                }
                
                if (err.name === 'AbortError') {
                    console.log('Request timed out after 30 seconds');
                    console.log('This might be due to proxy configuration issues');
                } else {
                    console.log('API request failed: ' + err.message);
                }
                
                // Continue execution without policy evaluation
                console.log('Continuing without policy evaluation due to API error');
            }
/*
        } catch (err: any) {
            console.log('---- DEBUG OUTPUT START ----')
            console.log('---- check-parameters.ts / checkParameters() - find policy via API catch error ----')
            console.log('---- Response Data ----')
            console.log(err.response)
            console.log('---- DEBUG OUTPUT END ----')
            console.error(err.response);
        }
*/
        


    }
    

    //this will go away in thex version of the action, function is deprecated - start
    if ( parameters.request_policy != ""){
        console.log('Policy file download required')
        policyCommand = buildJavaCommand('java -jar pipeline-scan.jar -vid '+parameters.vid+' -vkey '+parameters.vkey+' --request_policy "'+parameters.request_policy+'"')
        const policyDownloadOutput = await getPolicyFile(policyCommand,parameters)

        if (parameters.debug == 1 ){
            console.log('---- DEBUG OUTPUT START ----')
            console.log('---- check-parameters.ts / checkParameters() - if request policy == true ----')
            console.log('---- Policy Download command: '+policyCommand)
            console.log('---- Policy Downlaod Output: '+policyDownloadOutput)
            console.log('---- DEBUG OUTPUT END ----')
        }

        var policyFileName = parameters.request_policy.replace(/ /gi, "_")
        console.log('Policy Filen Name: '+policyFileName)
        scanCommand += " --policy_file "+policyFileName+".json"
    }
    //this will go away in thex version of the action, function is deprecated - end
        
    console.log('create pipeline-scan scan command')
    Object.entries(parameters).forEach(([key, value], index) => {
        if ( key != 'vid' && key != 'vkey' && key != 'run_method' && key != 'request_policy' && key != 'veracode_policy_name' && key != 'artifact_name' && value != "") {
                
            if (parameters.debug == 1 ){
                console.log('---- DEBUG OUTPUT START ----')
                console.log('---- check-parameters.ts / checkParameters() - run full scan----')
                console.log('---- Parameter: '+key+' value: '+value)
                 console.log('---- DEBUG OUTPUT END ----')
            }
            if ( key != "debug" && key != "store_baseline_file" && key != "store_baseline_file_branch" && key != "create_baseline_from" && key != "fail_build" ) {
                if ( key == "include" ){
                    scanCommand += " --"+key+" '"+value+"'"
                }
                else {
                scanCommand += " --"+key+" "+value
                }
            }
    

            if (parameters.debug == 1 ){
                console.log('---- DEBUG OUTPUT START ----')
                console.log('---- check-parameters.ts / checkParameters() - run full scan----')
                console.log('---- Pipeline Scan Command: '+scanCommand)
                console.log('---- DEBUG OUTPUT END ----')
            }
        }
    });



    if (parameters.debug == 1 ){
        console.log('---- DEBUG OUTPUT START ----')
        console.log('---- check-parameters.ts / checkParameters() - return value ----')
        console.log('---- Pipeline Scan Command: '+scanCommand)
        console.log('---- DEBUG OUTPUT END ----')
    }

    return scanCommand
}


