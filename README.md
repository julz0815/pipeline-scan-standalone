# Veracode Pipeline Scan Standalone CLI Tool

A standalone command-line tool for running Veracode Pipeline Scan outside of GitHub Actions. This tool submits binaries or source code archives to Veracode for security scanning.

The only prerequisite is to have the application compiled/packaged according to the Veracode Packaging Instructions [here](https://docs.veracode.com/r/compilation_packaging).

## About

The `pipeline-scan` tool is designed to be used in any CI/CD pipeline to submit a binary or source code zip to Veracode for security scanning. It supports scans for Java, JavaScript, Scala, Kotlin, Groovy and Android code.

For more information on Pipeline Scan, visit the [Veracode Docs](https://docs.veracode.com/r/Pipeline_Scan).

## Installation

```bash
npm install
npm run build
```

Or install globally:
```bash
npm install -g .
```

## Usage

The tool can be run from the command line with required and optional parameters. Parameters can be provided via:
- Command-line arguments: `--parameter=value`
- Environment variables: `PARAMETER=value` (uppercase with underscores)

### Basic Usage

```bash
veracode-pipeline-scan --vid=<vid> --vkey=<vkey> --file=<file>
```

Or using environment variables:

```bash
export VID=your_vid
export VKEY=your_vkey
export FILE=app.war
veracode-pipeline-scan
```

### Required Parameters

* `vid` - The Veracode API ID
* `vkey` - The Veracode API Secret Key
* `file` - The build artifact file to upload and scan, or a directory containing multiple files to scan

### Optional Parameters

* `veracode_policy_name` - Name of the Veracode default policy or custom-built policy to apply to the scan results
* `fail_on_severity` - Fail if flaws of specified severities are found (comma-separated list, e.g., "Very High,High")
* `fail_on_cwe` - Fail if flaws of specified CWEs are found (comma-separated list of CWE IDs)
* `baseline_file` - Filter the flaws that exist in the specified baseline file and show only the additional flaws in the current scan
* `policy_file` - A previously downloaded policy file that should be used to rate the findings
* `timeout` - Amount of time, in minutes, for the Pipeline Scan to wait before reporting an unsuccessful scan (default: 60 minutes, max: 60)
* `issue_details` - Enter `true` to show detailed messages for each issue in the results summary
* `summary_display` - Enter `true` to show a human-readable results summary on the console (default: `true`)
* `json_display` - Enter `true` to show the JSON containing the scan results on the console (default: `false`)
* `verbose` - Enter `true` to display detailed messages in the scan results (default: `false`)
* `summary_output` - Enter `true` to save the scan results as a human-readable file (default: `true`)
* `summary_output_file` - Enter the filename of the scan results summary file (default: `results.txt`)
* `json_output` - Enter `true` to save the scan results in JSON format (default: `true`)
* `json_output_file` - Rename the JSON file that contains the scan results (default: `results.json`)
* `filtered_json_output_file` - Enter the filename to save results that violate pass-fail criteria (default: `filtered_results.json`)
* `project_name` - Enter the name of the CI/CD code repository that runs a Pipeline Scan
* `project_url` - Enter the source control URL for the CI/CD code repository
* `project_ref` - Enter the source control reference, revision, or branch
* `app_id` - Enter the application profile ID for the application you want to upload and scan
* `development_stage` - Enter one of these values (case-sensitive): `Development`, `Testing`, `Release`
* `include` - Enter a case-sensitive, comma-separated list of name patterns that represent the names of the modules to scan as top-level modules
* `debug` - Enable debug mode. Set to `1` for on
* `store_baseline_file` - Enable the storage of a baseline file. Takes `true` or `false`
* `store_baseline_file_branch` - Enter the branch name where the baseline file should be stored
* `create_baseline_from` - From which results should the baseline file be created: `standard` = full results, `filtered` = filtered results
* `fail_build` - Fail the build upon findings. Takes `true` or `false` (default: `false`)

## Multi-File Scanning

If the `file` parameter points to a directory instead of a single file, the tool will automatically scan all files in that directory **simultaneously** (in parallel). Each file will be scanned separately, and output files will be automatically renamed to include the source filename:

- For a file named `app.war`, outputs will be: `app.war-results.json`, `app.war-filtered_results.json`, `app.war-results.txt`
- For multiple files, outputs will be prefixed with an index: `0-app.war-results.json`, `1-api.jar-results.json`, etc.

This replicates the matrix strategy functionality from GitHub Actions workflows, allowing you to scan multiple artifacts in a single run.

## Examples

### Basic Scan (Single File)

```bash
veracode-pipeline-scan --vid=myvid --vkey=mykey --file=app.war
```

### Multi-File Scan (Directory)

```bash
veracode-pipeline-scan --vid=myvid --vkey=mykey --file=./artifacts
```

This will scan all files in the `./artifacts` directory and generate separate result files for each.

### Scan with Policy and Fail on Findings

```bash
veracode-pipeline-scan \
  --vid=myvid \
  --vkey=mykey \
  --file=app.war \
  --veracode_policy_name="My Policy" \
  --fail_build=true
```

### Scan with Baseline File

```bash
veracode-pipeline-scan \
  --vid=myvid \
  --vkey=mykey \
  --file=app.war \
  --baseline_file=veracode-pipeline-scan-baseline-file.json \
  --fail_build=true
```

### Scan with Baseline File Creation

```bash
veracode-pipeline-scan \
  --vid=myvid \
  --vkey=mykey \
  --file=app.war \
  --store_baseline_file=true \
  --store_baseline_file_branch=main \
  --create_baseline_from=standard \
  --baseline_file=veracode-pipeline-scan-baseline-file.json \
  --fail_build=true
```

### Using Environment Variables

```bash
export VID=myvid
export VKEY=mykey
export FILE=app.war
export VERACODE_POLICY_NAME="My Policy"
export FAIL_BUILD=true
veracode-pipeline-scan
```

## Using Authenticated Proxies

If you are using authenticated proxies, you must provide 4 environment variables:

```
PROXY_HOST
PROXY_PORT
PROXY_USER
PROXY_PASS
```

Make sure to mask at least the `PROXY_PASS` environment variable in your CI/CD system.

## Baseline File Storage

If you store a baseline file from a pipeline scan, the tool will commit and push that file to a specified branch using git commands. The git user name and email can be configured via:

- `GIT_USER_NAME` environment variable (defaults to `GITHUB_ACTOR` if set, otherwise "Pipeline Scan")
- `GIT_USER_EMAIL` environment variable (defaults to `pipeline-scan@veracode.com`)

**ATTENTION**: Make sure that baseline file storage doesn't have any side effects on your repository. If you are not sure, don't store the baseline file from the tool itself. Instead, store it as an artifact and commit/push it yourself to the place where it should be stored.

## Building

The tool is written in TypeScript and needs to be compiled before use:

```bash
npm install
npm run build
```

The compiled JavaScript will be in the `dist/` directory.

## Output Files

The tool generates the following output files by default:

- `results.json` - Full scan results in JSON format
- `filtered_results.json` - Filtered results that violate pass-fail criteria
- `results.txt` - Human-readable summary of scan results

These filenames can be customized using the `json_output_file`, `filtered_json_output_file`, and `summary_output_file` parameters.

## Exit Codes

- `0` - Scan completed successfully (or no failures if `fail_build=false`)
- `1` - Scan failed or found issues that require the build to fail (when `fail_build=true`)
