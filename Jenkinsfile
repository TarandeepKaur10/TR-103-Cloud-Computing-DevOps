
pipeline {
    agent any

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
    }
}
