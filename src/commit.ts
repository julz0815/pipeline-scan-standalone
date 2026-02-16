#!/usr/bin/env node
import { execSync } from "child_process";



export function commitBasline (parameters:any)  {

    if ( parameters.store_baseline_file_branch == "" || parameters.create_baseline_from == "" ){
        console.log('To store a baseline file you need to set the parameters "store_baseline_file_branch" and "create_baseline_from" in order to work correctly')
    }
    else {
        console.log('Creating git command to push file')

        let baselineFileName = ""
        if( parameters.create_baseline_from == "standard"){
            baselineFileName = "results.json"
        }
        else if ( parameters.create_baseline_from == "filtered" ){
            baselineFileName = "filtered_results.json"
        }

        console.log('Baseline from : '+baselineFileName)
        if (parameters.debug == 1 ){
            console.log('---- DEBUG OUTPUT START ----')
            console.log('---- commit.ts / commitBasline() ----')
            console.log('---- Baseline file generated from '+baselineFileName)
            console.log('---- DEBUG OUTPUT END ----')
        }

        //CI_COMMIT_AUTHOR
        //git pull https://github.com/${process.env.GITHUB_REPOSITORY}.git ${parameters.store_baseline_file_branch}
        //HEAD:${parameters.store_baseline_file_branch}
        //git config pull.rebase true

        /*
        let gitCommand = `  git status
                            git config --global user.name "${ process.env.GITHUB_ACTOR }"
                            git config --global user.email "username@users.noreply.github.com"
                            git checkout -b ${parameters.store_baseline_file_branch}
                            git add "${baselineFileName}"
                            git commit -a -m "Veracode Baseline File push from pipeline"
                            git push -f -u origin ${parameters.store_baseline_file_branch}
                            `
        */

        // Use GIT_USER_NAME and GIT_USER_EMAIL env vars, or defaults
        const gitUserName = process.env.GIT_USER_NAME || process.env.GITHUB_ACTOR || 'Pipeline Scan'
        const gitUserEmail = process.env.GIT_USER_EMAIL || 'pipeline-scan@veracode.com'
        
        let gitCommand = `git config --global user.name "${gitUserName}"
        git config --global user.email "${gitUserEmail}"
        git add "${baselineFileName}"
        git stash push -- ${baselineFileName}
        git pull origin ${parameters.store_baseline_file_branch} || echo "Couldn't find remote branch"
        git checkout stash -- ${baselineFileName}
        git commit -m "Veracode Baseline File push from pipeline"
        git push origin HEAD:${parameters.store_baseline_file_branch} --force-with-lease`

        console.log('Git Command: '+gitCommand)
        
        if (parameters.debug == 1 ){
            console.log('---- DEBUG OUTPUT START ----')
            console.log('---- commit.ts / commitBasline() ----')
            console.log('---- Git Command: '+gitCommand)
            console.log('---- DEBUG OUTPUT END ----')
        }
        
        
        let commandOutput = ''
        try {
            execSync(gitCommand)
        } catch (ex:any){
            commandOutput = ex.stdout.toString()
        }
        return commandOutput
    }



}