#!/usr/bin/env node
import { readFileSync, existsSync, writeFileSync, statSync, readdirSync} from 'fs';
import { join, basename } from 'path';
import { downloadJar } from "./pipeline-scan";
import { runScan } from "./pipeline-scan";
import { checkParameters } from './check-parameters';
import { commitBasline } from './commit';

// Helper function to get parameter from CLI args or environment variables
function getParam(name: string, required: boolean = false): string {
    // Check CLI arguments first (format: --name=value or --name value)
    for (let i = 0; i < process.argv.length; i++) {
        if (process.argv[i] === `--${name}` && i + 1 < process.argv.length) {
            return process.argv[i + 1];
        }
        if (process.argv[i].startsWith(`--${name}=`)) {
            return process.argv[i].split('=')[1];
        }
    }
    
    // Fall back to environment variable
    const envName = name.toUpperCase().replace(/_/g, '_');
    const envValue = process.env[envName] || process.env[name];
    
    if (envValue) {
        return envValue;
    }
    
    if (required) {
        console.error(`Error: Required parameter '${name}' not provided. Use --${name}=value or set ${envName} environment variable.`);
        process.exit(1);
    }
    
    return '';
}

// Helper function to check if a path is a directory
function isDirectory(path: string): boolean {
    try {
        const stats = statSync(path);
        return stats.isDirectory();
    } catch (error) {
        return false;
    }
}

// Helper function to get all files from a directory
function getFilesFromDirectory(dirPath: string): string[] {
    try {
        const files = readdirSync(dirPath);
        return files
            .map(file => join(dirPath, file))
            .filter(filePath => {
                try {
                    const stats = statSync(filePath);
                    return stats.isFile();
                } catch {
                    return false;
                }
            });
    } catch (error) {
        console.error(`Error reading directory ${dirPath}:`, error);
        return [];
    }
}

// Helper function to show usage
function showUsage() {
    console.log(`
Veracode Pipeline Scan Standalone CLI Tool

Usage:
  veracode-pipeline-scan --vid=<vid> --vkey=<vkey> --file=<file> [options]

Required Parameters:
  --vid=<vid>              Veracode API ID (or set VID env var)
  --vkey=<vkey>            Veracode API Secret Key (or set VKEY env var)
  --file=<file>            Filename of the packaged application to upload and scan, or directory containing multiple files (or set FILE env var)

Optional Parameters:
  --veracode_policy_name=<name>    Name of the Veracode default policy or custom-built policy
  --fail_on_severity=<severities>  Fail if flaws of specified severities are found (comma-separated)
  --fail_on_cwe=<cwe_ids>          Fail if flaws of specified CWEs are found (comma-separated)
  --baseline_file=<file>           Filter flaws that exist in the specified baseline file
  --policy_file=<file>             Name of the local policy file to apply
  --timeout=<minutes>              Timeout in minutes (default: 60)
  --issue_details=<true|false>    Show detailed messages for each issue
  --summary_display=<true|false>   Show human-readable results summary (default: true)
  --json_display=<true|false>      Show JSON containing scan results (default: false)
  --verbose=<true|false>           Display detailed messages (default: false)
  --summary_output=<true|false>     Save scan results as human-readable file (default: true)
  --summary_output_file=<file>     Filename for summary output (default: results.txt)
  --json_output=<true|false>       Save scan results in JSON format (default: true)
  --json_output_file=<file>        Filename for JSON output (default: results.json)
  --filtered_json_output_file=<file>  Filename for filtered results (default: filtered_results.json)
  --project_name=<name>            Name of the CI/CD code repository
  --project_url=<url>              Source control URL for the repository
  --project_ref=<ref>              Source control reference, revision, or branch
  --app_id=<id>                    Application profile ID
  --development_stage=<stage>      Development stage: Development, Testing, or Release
  --include=<patterns>            Comma-separated list of module name patterns to include
  --debug=<1|0>                   Enable debug mode (1 for on)
  --store_baseline_file=<true|false>  Store baseline file (default: false)
  --store_baseline_file_branch=<branch>  Branch name where baseline file should be stored
  --create_baseline_from=<standard|filtered>  From which results to create baseline
  --fail_build=<true|false>       Fail the build upon findings (default: false)

Examples:
  veracode-pipeline-scan --vid=myvid --vkey=mykey --file=app.war
  veracode-pipeline-scan --vid=myvid --vkey=mykey --file=app.war --fail_build=true --veracode_policy_name="My Policy"
`);
}

// Check for help flag
if (process.argv.includes('--help') || process.argv.includes('-h')) {
    showUsage();
    process.exit(0);
}

// Get input params
let parameters:any = {}

const vid = getParam('vid', true);
parameters['vid'] = vid

const vkey = getParam('vkey', true);
parameters['vkey'] = vkey

const file = getParam('file', true);
parameters['file'] = file

const veracode_policy_name = getParam('veracode_policy_name');
parameters['veracode_policy_name'] = veracode_policy_name

const request_policy = getParam('request_policy');
parameters['request_policy'] = request_policy

const fail_on_severity = getParam('fail_on_severity');
parameters['fail_on_severity'] = fail_on_severity

const fail_on_cwe = getParam('fail_on_cwe');
parameters['fail_on_cwe'] = fail_on_cwe

const baseline_file = getParam('baseline_file');
parameters['baseline_file'] = baseline_file

const policy_name = getParam('policy_name');
parameters['policy_name'] = policy_name

const policy_file = getParam('policy_file');
parameters['policy_file'] = policy_file

const timeout = getParam('timeout');
parameters['timeout'] = timeout

const issue_details = getParam('issue_details');
parameters['issue_details'] = issue_details

const summary_display = getParam('summary_display');
parameters['summary_display'] = summary_display || 'true'

const json_display = getParam('json_display');
parameters['json_display'] = json_display || 'false'

const verbose = getParam('verbose');
parameters['verbose'] = verbose

const summary_output = getParam('summary_output');
parameters['summary_output'] = summary_output || 'true'

const summary_output_file = getParam('summary_output_file');
parameters['summary_output_file'] = summary_output_file || 'results.txt'

const json_output = getParam('json_output');
parameters['json_output'] = json_output || 'true'

const include = getParam('include');
parameters['include'] = include

const json_output_file = getParam('json_output_file');
parameters['json_output_file'] = json_output_file || 'results.json'

const filtered_json_output_file = getParam('filtered_json_output_file');
parameters['filtered_json_output_file'] = filtered_json_output_file || 'filtered_results.json'

const project_name = getParam('project_name');
parameters['project_name'] = project_name

const project_url = getParam('project_url');
parameters['project_url'] = project_url

const project_ref = getParam('project_ref');
parameters['project_ref'] = project_ref

const app_id = getParam('app_id');
parameters['app_id'] = app_id

const development_stage = getParam('development_stage');
parameters['development_stage'] = development_stage

const debug = getParam('debug');
parameters['debug'] = debug

const store_baseline_file = getParam('store_baseline_file');
parameters['store_baseline_file'] = store_baseline_file

const store_baseline_file_branch = getParam('store_baseline_file_branch');
parameters['store_baseline_file_branch'] = store_baseline_file_branch

const create_baseline_from = getParam('create_baseline_from');
parameters['create_baseline_from'] = create_baseline_from

const fail_build = getParam('fail_build');
parameters['fail_build'] = fail_build || 'false'

// Function to run scan for a single file
async function runScanForFile(filePath: string, parameters: any, fileIndex?: number, totalFiles?: number): Promise<{ success: boolean; output: string }> {
    const fileName = basename(filePath);
    const filePrefix = fileName.replace(/[^a-zA-Z0-9._-]/g, '_'); // Sanitize filename for use in output names
    
    // Create a copy of parameters for this specific file
    const fileParameters = { ...parameters };
    fileParameters['file'] = filePath;
    
    // Generate unique output filenames based on the file being scanned
    if (totalFiles && totalFiles > 1) {
        // If scanning multiple files, prefix output files with the filename
        const index = fileIndex !== undefined ? fileIndex : 0;
        fileParameters['json_output_file'] = `${index}-${filePrefix}-results.json`;
        fileParameters['filtered_json_output_file'] = `${index}-${filePrefix}-filtered_results.json`;
        fileParameters['summary_output_file'] = `${index}-${filePrefix}-results.txt`;
    } else {
        // Single file - use default names or keep user-specified names
        if (!parameters.json_output_file || parameters.json_output_file === 'results.json') {
            fileParameters['json_output_file'] = `${filePrefix}-results.json`;
        }
        if (!parameters.filtered_json_output_file || parameters.filtered_json_output_file === 'filtered_results.json') {
            fileParameters['filtered_json_output_file'] = `${filePrefix}-filtered_results.json`;
        }
        if (!parameters.summary_output_file || parameters.summary_output_file === 'results.txt') {
            fileParameters['summary_output_file'] = `${filePrefix}-results.txt`;
        }
    }
    
    if (parameters.debug == 1) {
        console.log('---- DEBUG OUTPUT START ----');
        console.log(`---- Scanning file: ${fileName} (${fileIndex !== undefined ? `${fileIndex + 1}/${totalFiles}` : 'single file'}) ----`);
        console.log('---- File path: ' + filePath);
        console.log('---- Output files will be:');
        console.log('----   JSON: ' + fileParameters['json_output_file']);
        console.log('----   Filtered JSON: ' + fileParameters['filtered_json_output_file']);
        console.log('----   Summary: ' + fileParameters['summary_output_file']);
        console.log('---- DEBUG OUTPUT END ----');
    }
    
    console.log(`\n${totalFiles && totalFiles > 1 ? `[${fileIndex !== undefined ? fileIndex + 1 : 1}/${totalFiles}] ` : ''}Running Pipeline Scan for: ${fileName}`);
    
    let scanCommandValue = await checkParameters(fileParameters);
    
    if (fileParameters.debug == 1) {
        console.log('---- DEBUG OUTPUT START ----');
        console.log('---- index.ts / runScanForFile() before run ----');
        console.log('---- Pipeline Scan Command: ' + scanCommandValue);
        console.log('---- DEBUG OUTPUT END ----');
    }
    
    let scanCommandOutput = await runScan(scanCommandValue, fileParameters);
    
    console.log(`Pipeline Scan Output for ${fileName}:`);
    console.log(scanCommandOutput);
    
    const rootDirectory = process.cwd();
    
    // Check if the results files exist and if not create empty files
    const jsonOutputPath = rootDirectory + '/' + fileParameters['json_output_file'];
    const filteredOutputPath = rootDirectory + '/' + fileParameters['filtered_json_output_file'];
    
    if (!existsSync(jsonOutputPath)) {
        console.log(`${fileParameters['json_output_file']} does not exist - creating empty file`);
        let emptyResults = {
            "findings": []
        };
        let emptyResultsString = JSON.stringify(emptyResults);
        
        try {
            writeFileSync(jsonOutputPath, emptyResultsString);
        } catch (error) {
            console.log('Error creating empty results file: ' + jsonOutputPath);
        }
    }
    
    if (!existsSync(filteredOutputPath)) {
        console.log(`${fileParameters['filtered_json_output_file']} does not exist - creating empty file`);
        let emptyResults = {
            "findings": []
        };
        let emptyResultsString = JSON.stringify(emptyResults);
        
        try {
            writeFileSync(filteredOutputPath, emptyResultsString);
        } catch (error) {
            console.log('Error creating empty filtered results file: ' + filteredOutputPath);
        }
    }
    
    if (fileParameters.debug == 1) {
        console.log('---- DEBUG OUTPUT START ----');
        console.log('---- index.ts / runScanForFile() file output ----');
        console.log('---- Root folder: ' + rootDirectory);
        console.log('---- Results Json File: ' + jsonOutputPath);
        console.log('---- Filtered Results Json File: ' + filteredOutputPath);
        console.log('---- Summary Output File: ' + rootDirectory + '/' + fileParameters['summary_output_file']);
        console.log('---- DEBUG OUTPUT END ----');
    }
    
    // Check if we need to fail the build
    let shouldFail = false;
    if (fileParameters.fail_build == "true") {
        const failureRegex = /FAILURE: Found \d+ issues!/;
        shouldFail = failureRegex.test(scanCommandOutput);
        
        if (fileParameters.debug == 1) {
            console.log('---- DEBUG OUTPUT START ----');
            console.log('---- index.ts / runScanForFile() check if we need to fail the build ----');
            console.log('---- Fail build value found: ' + shouldFail);
            console.log('---- DEBUG OUTPUT END ----');
        }
    }
    
    return {
        success: !shouldFail,
        output: scanCommandOutput
    };
}

async function run (parameters:any){
    downloadJar()
    
    const filePath = parameters.file;
    
    // Check if the file parameter is a directory
    if (isDirectory(filePath)) {
        console.log(`File parameter is a directory: ${filePath}`);
        console.log('Scanning all files in the directory...');
        
        const files = getFilesFromDirectory(filePath);
        
        if (files.length === 0) {
            console.error(`No files found in directory: ${filePath}`);
            process.exit(1);
        }
        
        console.log(`Found ${files.length} file(s) to scan:`);
        files.forEach((file, index) => {
            console.log(`  ${index + 1}. ${basename(file)}`);
        });
        
        console.log('\nRunning all scans simultaneously...\n');
        
        // Run all scans in parallel
        const scanPromises = files.map((file, index) => {
            return runScanForFile(file, parameters, index, files.length)
                .then(result => ({
                    file: basename(file),
                    success: result.success,
                    output: result.output
                }))
                .catch(error => {
                    console.error(`Error scanning file ${basename(file)}:`, error);
                    return {
                        file: basename(file),
                        success: false,
                        output: String(error)
                    };
                });
        });
        
        // Wait for all scans to complete
        const scanResults = await Promise.all(scanPromises);
        
        // Check if any scans failed
        const hasFailures = scanResults.some(result => !result.success);
        
        // Summary
        console.log('\n=== Scan Summary ===');
        const successCount = scanResults.filter(r => r.success).length;
        const failureCount = scanResults.filter(r => !r.success).length;
        console.log(`Total files scanned: ${files.length}`);
        console.log(`Successful: ${successCount}`);
        console.log(`Failed: ${failureCount}`);
        
        // Handle baseline file storage (only for the last file or all files - user's choice)
        // For now, we'll skip baseline storage for multi-file scans as it's ambiguous which file to use
        if (parameters.store_baseline_file == 'true' && files.length === 1) {
            console.log('Baseline File should be stored');
            let commitCommandOutput:any = await commitBasline(parameters);
            console.log('Git Command Output');
            console.log(commitCommandOutput);
        } else if (parameters.store_baseline_file == 'true' && files.length > 1) {
            console.log('Warning: Baseline file storage is not supported for multi-file scans. Skipping baseline storage.');
        }
        
        // Check if we need to fail the build
        if (parameters.fail_build == "true" && hasFailures) {
            console.log('\nThere are flaws found that require the build to fail');
            scanResults.forEach(result => {
                if (!result.success) {
                    console.error(`\n--- Failures for ${result.file} ---`);
                    console.error(result.output);
                }
            });
            process.exit(1);
        }
        
    } else {
        // Single file scan (original behavior)
        if (!existsSync(filePath)) {
            console.error(`Error: File not found: ${filePath}`);
            process.exit(1);
        }
        
        const result = await runScanForFile(filePath, parameters);
        
        if (parameters.store_baseline_file == 'true') {
            console.log('Baseline File should be stored');
            let commitCommandOutput:any = await commitBasline(parameters);
            console.log('Git Command Output');
            console.log(commitCommandOutput);
        }
        
        if (parameters.fail_build == "true" && !result.success) {
            console.log('There are flaws found that require the build to fail');
            console.error(result.output);
            process.exit(1);
        }
    }
}

run(parameters).catch((error) => {
    console.error('Error running pipeline scan:', error);
    process.exit(1);
});
