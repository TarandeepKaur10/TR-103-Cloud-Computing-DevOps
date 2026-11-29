pipeline {
    agent any

    options {
        disableConcurrentBuilds()
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Verify Docker') {
            steps {
                bat 'docker --version'
                bat 'docker compose version'
            }
        }

        stage('Build Frontend') {
            steps {
                bat 'cd frontend && npm ci && npm run build'
            }
        }

        stage('Build Backend Image') {
            steps {
                bat 'docker build -t campora-backend:jenkins ./backend'
            }
        }

        stage('Deploy with Docker Compose') {
            steps {
                bat 'docker compose -f docker-compose.jenkins.yml up -d --build'
            }
        }

        stage('Verify Deployment') {
            steps {
                bat 'docker compose -f docker-compose.jenkins.yml ps'
                bat 'curl.exe --fail --retry 12 --retry-delay 5 --retry-connrefused http://localhost/api/health'
            }
        }
    }
}
