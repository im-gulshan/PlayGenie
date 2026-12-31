def runCmd(String command) {
    if (isUnix()) {
        sh command
    } else {
        bat command
    }
}

def getBrowserCacheEnv() {
    if (isUnix()) {
        return []
    }
    return ['PLAYWRIGHT_BROWSERS_PATH=C:\\ProgramData\\playwright-browsers']
}

pipeline {
    agent any

    // Tell Jenkins to use the Node.js installation named "NodeJS-20"
    // Configure this name in: Manage Jenkins -> Tools -> NodeJS installations
    tools {
        nodejs 'NodeJS-20'
    }

    parameters {
        choice(name: 'PRODUCT', choices: ['saucedemo', 'portfolio'], description: 'Select the product to execute')
        choice(name: 'TEST_ENV', choices: ['qa'], description: 'Target environment')
        choice(name: 'BROWSER', choices: ['chromium', 'firefox', 'webkit'], description: 'Browser to run tests on')
        booleanParam(name: 'HEADLESS', defaultValue: true, description: 'Run in headless mode')
        string(name: 'TAGS', defaultValue: '', description: 'Cucumber tags to execute (e.g. @smoke, leave empty for all)')
        string(name: 'PARALLEL_WORKERS', defaultValue: '2', description: 'Number of parallel workers')
        booleanParam(name: 'RECORD_VIDEO', defaultValue: false, description: 'Record video of tests')
    }

    environment {
        // Map Jenkins parameters directly to the environment variables our framework expects
        CI           = 'true'
        TEST_ENV     = "${params.TEST_ENV}"
        BROWSER      = "${params.BROWSER}"
        HEADLESS     = "${params.HEADLESS}"
        RECORD_VIDEO = "${params.RECORD_VIDEO}"
    }

    stages {
        stage('Validate Parameters') {
            steps {
                script {
                    if (!(params.PARALLEL_WORKERS ==~ /^[1-9][0-9]*$/)) {
                        error("Invalid PARALLEL_WORKERS value: '${params.PARALLEL_WORKERS}'. Expected a positive integer.")
                    }
                    if (params.TAGS && !(params.TAGS ==~ /^[a-zA-Z0-9_@() \t-]+$/)) {
                        error("Invalid TAGS expression: '${params.TAGS}'. Only letters, digits, _, -, @, parentheses, and spaces are allowed.")
                    }
                }
            }
        }

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                script {
                    runCmd('npm ci')
                    withEnv(getBrowserCacheEnv()) {
                        runCmd("npx playwright install --with-deps ${params.BROWSER}")
                    }
                }
            }
        }

        stage('Typecheck & Lint') {
            steps {
                script {
                    runCmd('npx tsc --noEmit')
                    runCmd('npm run lint')
                }
            }
        }

        stage('Generate Auth State') {
            when {
                expression { fileExists("products/${params.PRODUCT}/auth/setup.ts") }
            }
            steps {
                script {
                    if (params.PRODUCT == 'saucedemo') {
                        withCredentials([string(credentialsId: 'sauce-password', variable: 'SAUCE_PASSWORD')]) {
                            withEnv(getBrowserCacheEnv()) {
                                runCmd("npm run auth:${params.PRODUCT}")
                            }
                        }
                    } else {
                        withEnv(getBrowserCacheEnv()) {
                            runCmd("npm run auth:${params.PRODUCT}")
                        }
                    }
                }
            }
        }

        stage('Execute UI Tests') {
            steps {
                script {
                    // Remove stale JSON reports so previous runs never mix into this report
                    runCmd('node -e "const fs=require(\'fs\'),p=\'reports\';if(fs.existsSync(p))for(const f of fs.readdirSync(p))if(f.endsWith(\'-report.json\'))fs.unlinkSync(p+\'/\'+f);"')

                    def tagArg      = params.TAGS ? "--tags \"${params.TAGS}\"" : ""
                    def cucumberCmd = "npx cucumber-js -p ${params.PRODUCT} --parallel ${params.PARALLEL_WORKERS} ${tagArg}".trim()

                    def executeTests = {
                        withEnv(getBrowserCacheEnv()) {
                            // catchError marks the build FAILURE on test errors while still allowing
                            // report generation and artifact publishing stages to run.
                            catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
                                echo "Executing: ${cucumberCmd}"
                                runCmd(cucumberCmd)
                            }
                        }
                    }

                    if (params.PRODUCT == 'saucedemo') {
                        withCredentials([string(credentialsId: 'sauce-password', variable: 'SAUCE_PASSWORD')]) {
                            executeTests()
                        }
                    } else {
                        executeTests()
                    }
                }
            }
        }

        stage('Generate HTML Report') {
            steps {
                script {
                    catchError(buildResult: 'FAILURE', stageResult: 'UNSTABLE') {
                        runCmd('npm run report')
                    }
                }
            }
        }

        stage('Publish Reports') {
            steps {
                // archiveArtifacts and publishHTML are workspace steps — they must live
                // inside a stage, not in post{}.
                archiveArtifacts artifacts: 'reports/html-report/**/*', allowEmptyArchive: true
                archiveArtifacts artifacts: 'reports/artifacts/**/*',   allowEmptyArchive: true
                archiveArtifacts artifacts: 'logs/**/*',                allowEmptyArchive: true

                // Requires HTML Publisher plugin.
                publishHTML([
                    allowMissing:          true,
                    alwaysLinkToLastBuild: true,
                    keepAll:               true,
                    reportDir:             'reports/html-report',
                    reportFiles:           'index.html',
                    reportName:            'Cucumber HTML Report'
                ])

                // Requires Cucumber Reports plugin. Provides historical trend graphs.
                cucumber buildStatus: 'FAILURE',
                         customCssFiles: '',
                         customJsFiles: '',
                         failedFeaturesNumber: 0,
                         failedScenariosNumber: 0,
                         failedStepsNumber: 0,
                         fileIncludePattern: 'reports/*.json',
                         pendingStepsNumber: 0,
                         skippedStepsNumber: 0,
                         sortingMethod: 'ALPHABETICAL',
                         undefinedStepsNumber: 0
            }
        }
    }

    post {
        always {
            script {
                def status = currentBuild.currentResult
                def emoji = status == 'SUCCESS' ? '✅' : '❌'
                def msg = "${emoji} PlayGenie Execution [${params.PRODUCT} - ${params.TEST_ENV}]: ${status}\\nReport: ${env.BUILD_URL}cucumber-html-reports/overview-features.html"

                // Example Slack Notification (Requires Slack Notification Plugin)
                // slackSend(channel: '#qa-automation', message: msg, color: status == 'SUCCESS' ? 'good' : 'danger')

                // Example Email Notification (Requires Email Extension Plugin)
                // emailext(
                //     subject: "Test Execution ${status}: Build #${env.BUILD_NUMBER}",
                //     body: msg,
                //     to: 'qa-team@example.com'
                // )

                echo "Notification that would be sent: ${msg}"
            }
        }
        failure {
            echo 'Tests encountered failures. Please review the attached Cucumber Report and Playwright Traces.'
        }
    }
}
