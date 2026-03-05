#!/bin/bash

################################################################################
# Multi-Project Startup Script for Raspberry Pi
################################################################################
# This script starts all web applications and services running on your
# Raspberry Pi. Each project can be configured to start with different
# methods (Docker Compose, npm, node, etc.)
#
# Usage:
#   ./start_all_services.sh          # Start all services in background
#   ./start_all_services.sh --foreground  # Start all services in foreground
#   ./start_all_services.sh --stop    # Stop all services
#
# To add a new project:
#   1. Add a new function below following the naming pattern: start_<project_name>
#   2. Add a call to that function in the main() function
#   3. Add corresponding stop function if needed
################################################################################

# Set script directory as base path
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Color codes for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Log file for all startup activities
LOG_FILE="$SCRIPT_DIR/startup.log"
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

# Function to log messages
log_message() {
    echo -e "$1" | tee -a "$LOG_FILE"
}

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check if a port is already in use
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
        return 0  # Port is in use
    else
        return 1  # Port is free
    fi
}

################################################################################
# PROJECT STARTUP FUNCTIONS
# Each project should have its own startup function
################################################################################

# Start Strebla Innovations Website
# This project uses Docker Compose to run:
#   - PostgreSQL database (port 5432)
#   - Backend API server (port 8002)
#   - Frontend web server (port 8001)
start_strebla_innovations() {
    local project_name="Strebla Innovations Website"
    local project_path="$SCRIPT_DIR/Strebla Innovation Website"
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    # Check if project directory exists
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        return 1
    fi
    
    # Check if Docker is installed and running
    if ! command_exists docker; then
        log_message "${RED}✗ Error: Docker is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check Docker daemon status with better error detection
    local docker_error_output
    docker_error_output=$(docker info 2>&1)
    local docker_exit_code=$?
    
    if [ $docker_exit_code -ne 0 ]; then
        # Check if Docker service is running via systemctl
        if command_exists systemctl; then
            local docker_status
            docker_status=$(systemctl is-active docker 2>/dev/null)
            if [ "$docker_status" != "active" ]; then
                log_message "${RED}✗ Error: Docker daemon is not running${NC}"
                log_message "${YELLOW}  Docker service status: ${docker_status:-unknown}${NC}"
                log_message "${YELLOW}  Try: sudo systemctl start docker${NC}"
                log_message "${YELLOW}  To enable on boot: sudo systemctl enable docker${NC}"
                return 1
            fi
        fi
        
        # Check if it's a permission issue
        if echo "$docker_error_output" | grep -qi "permission denied\|got permission denied"; then
            log_message "${RED}✗ Error: Permission denied accessing Docker${NC}"
            log_message "${YELLOW}  Your user needs to be added to the docker group${NC}"
            log_message "${YELLOW}  Run: sudo usermod -aG docker $USER${NC}"
            log_message "${YELLOW}  Then: newgrp docker${NC}"
            log_message "${YELLOW}  Or log out and log back in${NC}"
            return 1
        fi
        
        # Generic error
        log_message "${RED}✗ Error: Cannot connect to Docker${NC}"
        log_message "${YELLOW}  Error details: $docker_error_output${NC}"
        if command_exists systemctl; then
            log_message "${YELLOW}  Check Docker status: sudo systemctl status docker${NC}"
        fi
        return 1
    fi
    
    # Check if docker-compose is available
    if ! command_exists docker-compose && ! docker compose version >/dev/null 2>&1; then
        log_message "${RED}✗ Error: docker-compose is not installed${NC}"
        return 1
    fi
    
    # Check if ports are already in use
    if check_port 8001; then
        log_message "${YELLOW}⚠ Warning: Port 8001 (frontend) is already in use${NC}"
    fi
    
    if check_port 8002; then
        log_message "${YELLOW}⚠ Warning: Port 8002 (backend) is already in use${NC}"
    fi
    
    if check_port 5432; then
        log_message "${YELLOW}⚠ Warning: Port 5432 (PostgreSQL) is already in use${NC}"
    fi
    
    # Navigate to project directory
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    # Start services using Docker Compose
    # Use 'docker compose' (newer) or 'docker-compose' (older) depending on what's available
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    # Clean up any existing containers first to avoid conflicts
    log_message "${GREEN}→ Cleaning up existing containers...${NC}"
    
    # First, try docker compose down to clean up the compose stack
    $COMPOSE_CMD down --remove-orphans 2>/dev/null
    
    # Explicitly remove containers by name if they still exist (handles containers created outside of compose)
    local container_names=("strebla_db" "strebla_backend" "strebla_frontend")
    for container_name in "${container_names[@]}"; do
        if docker ps -a --format "{{.Names}}" | grep -q "^${container_name}$"; then
            log_message "${YELLOW}  Removing existing container: ${container_name}${NC}"
            docker rm -f "${container_name}" 2>/dev/null || true
        fi
    done
    
    log_message "${GREEN}→ Starting Docker containers...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        # Run in foreground - this will block until stopped
        log_message "${GREEN}Running in foreground mode (Ctrl+C to stop)${NC}"
        $COMPOSE_CMD up
    else
        # Run in background (detached mode)
        $COMPOSE_CMD up -d
        
        if [ $? -eq 0 ]; then
            log_message "${GREEN}✓ $project_name started successfully${NC}"
            log_message "${GREEN}  Frontend: http://localhost:8001${NC}"
            log_message "${GREEN}  Backend API: http://localhost:8002${NC}"
            log_message "${GREEN}  Database: localhost:5432${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            return 1
        fi
    fi
    
    # Return to script directory
    cd "$SCRIPT_DIR"
    
    return 0
}

# Stop Strebla Innovations Website
stop_strebla_innovations() {
    local project_name="Strebla Innovations Website"
    local project_path="$SCRIPT_DIR/Strebla Innovation Website"
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${YELLOW}⚠ Project directory not found, skipping...${NC}"
        return 0
    fi
    
    cd "$project_path" || return 1
    
    # Use 'docker compose' (newer) or 'docker-compose' (older)
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    $COMPOSE_CMD down
    
    if [ $? -eq 0 ]; then
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${RED}✗ Error stopping $project_name${NC}"
    fi
    
    cd "$SCRIPT_DIR"
}

# Start Reel Minder
# This project uses Node.js to run:
#   - Express server (port 8003)
start_reel_minder() {
    local project_name="Reel Minder"
    local project_path="$SCRIPT_DIR/Reel Minder"
    local port=8003
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    # Check if project directory exists
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        return 1
    fi
    
    # Check if Node.js is installed
    if ! command_exists node; then
        log_message "${RED}✗ Error: Node.js is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check if npm is installed
    if ! command_exists npm; then
        log_message "${RED}✗ Error: npm is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check if port is already in use
    if check_port $port; then
        log_message "${YELLOW}⚠ Warning: Port $port is already in use${NC}"
        # Try to find if it's already running
        local pid=$(lsof -ti :$port)
        if [ -n "$pid" ]; then
            log_message "${YELLOW}  Process $pid is using port $port${NC}"
            log_message "${YELLOW}  Skipping startup - service may already be running${NC}"
            return 0
        fi
    fi
    
    # Navigate to project directory
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    # Check if node_modules exists, if not install dependencies
    if [ ! -d "node_modules" ]; then
        log_message "${YELLOW}→ Installing dependencies...${NC}"
        npm install
        if [ $? -ne 0 ]; then
            log_message "${RED}✗ Error: Failed to install dependencies${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    log_message "${GREEN}→ Starting Node.js server...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        # Run in foreground - this will block until stopped
        log_message "${GREEN}Running in foreground mode (Ctrl+C to stop)${NC}"
        npm start
    else
        # Run in background
        nohup npm start > "$project_path/reel-minder.log" 2>&1 &
        local pid=$!
        
        # Wait a moment to check if it started successfully
        sleep 2
        
        if ps -p $pid > /dev/null 2>&1; then
            log_message "${GREEN}✓ $project_name started successfully (PID: $pid)${NC}"
            log_message "${GREEN}  Server: http://localhost:$port${NC}"
            log_message "${GREEN}  Log file: $project_path/reel-minder.log${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            log_message "${YELLOW}  Check log file: $project_path/reel-minder.log${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    # Return to script directory
    cd "$SCRIPT_DIR"
    
    return 0
}

# Stop Reel Minder
stop_reel_minder() {
    local project_name="Reel Minder"
    local project_path="$SCRIPT_DIR/Reel Minder"
    local port=8003
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${YELLOW}⚠ Project directory not found, skipping...${NC}"
        return 0
    fi
    
    # Find and kill process using port 8003
    local pid=$(lsof -ti :$port)
    
    if [ -n "$pid" ]; then
        log_message "${GREEN}→ Stopping process $pid on port $port...${NC}"
        kill $pid
        
        # Wait a moment and check if it's stopped
        sleep 1
        if ps -p $pid > /dev/null 2>&1; then
            log_message "${YELLOW}→ Process still running, forcing termination...${NC}"
            kill -9 $pid
        fi
        
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${YELLOW}⚠ No process found running on port $port${NC}"
    fi
}

# Start My Storyboard
# This project uses Vite to run:
#   - Vite dev server (port 8004)
start_my_storyboard() {
    local project_name="My Storyboard"
    local project_path="$SCRIPT_DIR/My Storyboard"
    local port=8004
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    # Check if project directory exists
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        return 1
    fi
    
    # Check if Node.js is installed
    if ! command_exists node; then
        log_message "${RED}✗ Error: Node.js is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check if npm is installed
    if ! command_exists npm; then
        log_message "${RED}✗ Error: npm is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check if port is already in use and kill existing process
    if check_port $port; then
        local pid=$(lsof -ti :$port)
        if [ -n "$pid" ]; then
            log_message "${YELLOW}⚠ Warning: Port $port is already in use by process $pid${NC}"
            log_message "${GREEN}→ Stopping existing process on port $port...${NC}"
            kill $pid 2>/dev/null
            
            # Wait a moment and check if it's stopped
            sleep 2
            if ps -p $pid > /dev/null 2>&1; then
                log_message "${YELLOW}→ Process still running, forcing termination...${NC}"
                kill -9 $pid 2>/dev/null
                sleep 1
            fi
            
            # Verify port is now free
            if check_port $port; then
                log_message "${RED}✗ Error: Failed to free port $port${NC}"
                return 1
            else
                log_message "${GREEN}✓ Port $port is now free${NC}"
            fi
        fi
    fi
    
    # Navigate to project directory
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    # Check if node_modules exists, if not install dependencies
    if [ ! -d "node_modules" ]; then
        log_message "${YELLOW}→ Installing dependencies...${NC}"
        npm install
        if [ $? -ne 0 ]; then
            log_message "${RED}✗ Error: Failed to install dependencies${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    log_message "${GREEN}→ Starting Vite dev server...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        # Run in foreground - this will block until stopped
        log_message "${GREEN}Running in foreground mode (Ctrl+C to stop)${NC}"
        npm run dev
    else
        # Run in background
        nohup npm run dev > "$project_path/my-storyboard.log" 2>&1 &
        local pid=$!
        
        # Wait a moment to check if it started successfully
        sleep 3
        
        if ps -p $pid > /dev/null 2>&1; then
            log_message "${GREEN}✓ $project_name started successfully (PID: $pid)${NC}"
            log_message "${GREEN}  Server: http://localhost:$port${NC}"
            log_message "${GREEN}  Log file: $project_path/my-storyboard.log${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            log_message "${YELLOW}  Check log file: $project_path/my-storyboard.log${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    # Return to script directory
    cd "$SCRIPT_DIR"
    
    return 0
}

# Stop My Storyboard
stop_my_storyboard() {
    local project_name="My Storyboard"
    local project_path="$SCRIPT_DIR/My Storyboard"
    local port=8004
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${YELLOW}⚠ Project directory not found, skipping...${NC}"
        return 0
    fi
    
    # Find and kill process using port 8004
    local pid=$(lsof -ti :$port)
    
    if [ -n "$pid" ]; then
        log_message "${GREEN}→ Stopping process $pid on port $port...${NC}"
        kill $pid
        
        # Wait a moment and check if it's stopped
        sleep 1
        if ps -p $pid > /dev/null 2>&1; then
            log_message "${YELLOW}→ Process still running, forcing termination...${NC}"
            kill -9 $pid
        fi
        
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${YELLOW}⚠ No process found running on port $port${NC}"
    fi
}

# Start The Ministry of Correct Spelling
# This project uses Vite to run:
#   - Vite dev server (port 8005)
start_ministry_of_correct_spelling() {
    local project_name="The Ministry of Correct Spelling"
    local project_path="$SCRIPT_DIR/The Ministry of Correct Spelling"
    local port=8005
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    # Check if project directory exists
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        return 1
    fi
    
    # Check if Node.js is installed
    if ! command_exists node; then
        log_message "${RED}✗ Error: Node.js is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check if npm is installed
    if ! command_exists npm; then
        log_message "${RED}✗ Error: npm is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check if port is already in use and kill existing process
    if check_port $port; then
        local pid=$(lsof -ti :$port)
        if [ -n "$pid" ]; then
            log_message "${YELLOW}⚠ Warning: Port $port is already in use by process $pid${NC}"
            log_message "${GREEN}→ Stopping existing process on port $port...${NC}"
            kill $pid 2>/dev/null
            
            # Wait a moment and check if it's stopped
            sleep 2
            if ps -p $pid > /dev/null 2>&1; then
                log_message "${YELLOW}→ Process still running, forcing termination...${NC}"
                kill -9 $pid 2>/dev/null
                sleep 1
            fi
            
            # Verify port is now free
            if check_port $port; then
                log_message "${RED}✗ Error: Failed to free port $port${NC}"
                return 1
            else
                log_message "${GREEN}✓ Port $port is now free${NC}"
            fi
        fi
    fi
    
    # Navigate to project directory
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    # Check if node_modules exists, if not install dependencies
    if [ ! -d "node_modules" ]; then
        log_message "${YELLOW}→ Installing dependencies...${NC}"
        npm install
        if [ $? -ne 0 ]; then
            log_message "${RED}✗ Error: Failed to install dependencies${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    log_message "${GREEN}→ Starting Vite dev server...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        # Run in foreground - this will block until stopped
        log_message "${GREEN}Running in foreground mode (Ctrl+C to stop)${NC}"
        npm run dev
    else
        # Run in background
        nohup npm run dev > "$project_path/ministry-of-correct-spelling.log" 2>&1 &
        local pid=$!
        
        # Wait a moment to check if it started successfully
        sleep 3
        
        if ps -p $pid > /dev/null 2>&1; then
            log_message "${GREEN}✓ $project_name started successfully (PID: $pid)${NC}"
            log_message "${GREEN}  Server: http://localhost:$port${NC}"
            log_message "${GREEN}  Log file: $project_path/ministry-of-correct-spelling.log${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            log_message "${YELLOW}  Check log file: $project_path/ministry-of-correct-spelling.log${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    # Return to script directory
    cd "$SCRIPT_DIR"
    
    return 0
}

# Stop The Ministry of Correct Spelling
stop_ministry_of_correct_spelling() {
    local project_name="The Ministry of Correct Spelling"
    local project_path="$SCRIPT_DIR/The Ministry of Correct Spelling"
    local port=8005
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${YELLOW}⚠ Project directory not found, skipping...${NC}"
        return 0
    fi
    
    # Find and kill process using port 8005
    local pid=$(lsof -ti :$port)
    
    if [ -n "$pid" ]; then
        log_message "${GREEN}→ Stopping process $pid on port $port...${NC}"
        kill $pid
        
        # Wait a moment and check if it's stopped
        sleep 1
        if ps -p $pid > /dev/null 2>&1; then
            log_message "${YELLOW}→ Process still running, forcing termination...${NC}"
            kill -9 $pid
        fi
        
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${YELLOW}⚠ No process found running on port $port${NC}"
    fi
}

# Start Mailstorm
# This project uses Node.js/Vite to run:
#   - Express backend server (port 8006)
#   - Vite dev server (port 8007)
start_mailstorm() {
    local project_name="Mailstorm"
    local project_path="$SCRIPT_DIR/Mailstorm"
    local backend_port=8006
    local frontend_port=8007
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    # Check if project directory exists
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        return 1
    fi
    
    # Check if Node.js is installed
    if ! command_exists node; then
        log_message "${RED}✗ Error: Node.js is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check if npm is installed
    if ! command_exists npm; then
        log_message "${RED}✗ Error: npm is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check if ports are already in use
    if check_port $backend_port; then
        local pid=$(lsof -ti :$backend_port)
        if [ -n "$pid" ]; then
            log_message "${YELLOW}⚠ Warning: Port $backend_port (backend) is already in use by process $pid${NC}"
            log_message "${YELLOW}  Skipping startup - backend may already be running${NC}"
        fi
    fi
    
    if check_port $frontend_port; then
        local pid=$(lsof -ti :$frontend_port)
        if [ -n "$pid" ]; then
            log_message "${YELLOW}⚠ Warning: Port $frontend_port (frontend) is already in use by process $pid${NC}"
            log_message "${YELLOW}  Skipping startup - frontend may already be running${NC}"
            return 0
        fi
    fi
    
    # Navigate to project directory
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    # Check if node_modules exists, if not install dependencies
    if [ ! -d "node_modules" ]; then
        log_message "${YELLOW}→ Installing dependencies...${NC}"
        npm install
        if [ $? -ne 0 ]; then
            log_message "${RED}✗ Error: Failed to install dependencies${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    log_message "${GREEN}→ Starting backend and frontend servers...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        # Run in foreground - this will block until stopped
        log_message "${GREEN}Running in foreground mode (Ctrl+C to stop)${NC}"
        npm run dev:all
    else
        # Run in background
        nohup npm run dev:all > "$project_path/mailstorm.log" 2>&1 &
        local pid=$!
        
        # Wait a moment to check if it started successfully
        sleep 3
        
        if ps -p $pid > /dev/null 2>&1; then
            log_message "${GREEN}✓ $project_name started successfully (PID: $pid)${NC}"
            log_message "${GREEN}  Frontend: http://localhost:$frontend_port${NC}"
            log_message "${GREEN}  Backend API: http://localhost:$backend_port${NC}"
            log_message "${GREEN}  Log file: $project_path/mailstorm.log${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            log_message "${YELLOW}  Check log file: $project_path/mailstorm.log${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    # Return to script directory
    cd "$SCRIPT_DIR"
    
    return 0
}

# Stop Mailstorm
stop_mailstorm() {
    local project_name="Mailstorm"
    local backend_port=8006
    local frontend_port=8007
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    # Find and kill processes using ports 8006 and 8007
    local backend_pid=$(lsof -ti :$backend_port)
    local frontend_pid=$(lsof -ti :$frontend_port)
    
    if [ -n "$backend_pid" ]; then
        log_message "${GREEN}→ Stopping backend process $backend_pid on port $backend_port...${NC}"
        kill $backend_pid 2>/dev/null
        
        # Wait a moment and check if it's stopped
        sleep 1
        if ps -p $backend_pid > /dev/null 2>&1; then
            log_message "${YELLOW}→ Process still running, forcing termination...${NC}"
            kill -9 $backend_pid 2>/dev/null
        fi
    fi
    
    if [ -n "$frontend_pid" ]; then
        log_message "${GREEN}→ Stopping frontend process $frontend_pid on port $frontend_port...${NC}"
        kill $frontend_pid 2>/dev/null
        
        # Wait a moment and check if it's stopped
        sleep 1
        if ps -p $frontend_pid > /dev/null 2>&1; then
            log_message "${YELLOW}→ Process still running, forcing termination...${NC}"
            kill -9 $frontend_pid 2>/dev/null
        fi
    fi
    
    if [ -n "$backend_pid" ] || [ -n "$frontend_pid" ]; then
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${YELLOW}⚠ No processes found running on ports $backend_port or $frontend_port${NC}"
    fi
}

# Start Coastal Hound (Dev)
# Uses "Coastal Hound Dev" directory (dev branch). Docker Compose: ports 8070, 8071, 8072.
# Domains: dev.coastalhound.com, dev.coastalhound.co.za
start_coastal_hound() {
    local project_name="Coastal Hound (Dev)"
    local project_path="$SCRIPT_DIR/Coastal Hound Dev"
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    # Check if project directory exists
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        return 1
    fi
    
    # Check if Docker is installed and running
    if ! command_exists docker; then
        log_message "${RED}✗ Error: Docker is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check Docker daemon status with better error detection
    local docker_error_output
    docker_error_output=$(docker info 2>&1)
    local docker_exit_code=$?
    
    if [ $docker_exit_code -ne 0 ]; then
        # Check if Docker service is running via systemctl
        if command_exists systemctl; then
            local docker_status
            docker_status=$(systemctl is-active docker 2>/dev/null)
            if [ "$docker_status" != "active" ]; then
                log_message "${RED}✗ Error: Docker daemon is not running${NC}"
                log_message "${YELLOW}  Docker service status: ${docker_status:-unknown}${NC}"
                log_message "${YELLOW}  Try: sudo systemctl start docker${NC}"
                log_message "${YELLOW}  To enable on boot: sudo systemctl enable docker${NC}"
                return 1
            fi
        fi
        
        # Check if it's a permission issue
        if echo "$docker_error_output" | grep -qi "permission denied\|got permission denied"; then
            log_message "${RED}✗ Error: Permission denied accessing Docker${NC}"
            log_message "${YELLOW}  Your user needs to be added to the docker group${NC}"
            log_message "${YELLOW}  Run: sudo usermod -aG docker $USER${NC}"
            log_message "${YELLOW}  Then: newgrp docker${NC}"
            log_message "${YELLOW}  Or log out and log back in${NC}"
            return 1
        fi
        
        # Generic error
        log_message "${RED}✗ Error: Cannot connect to Docker${NC}"
        log_message "${YELLOW}  Error details: $docker_error_output${NC}"
        if command_exists systemctl; then
            log_message "${YELLOW}  Check Docker status: sudo systemctl status docker${NC}"
        fi
        return 1
    fi
    
    # Check if docker-compose is available
    if ! command_exists docker-compose && ! docker compose version >/dev/null 2>&1; then
        log_message "${RED}✗ Error: docker-compose is not installed${NC}"
        return 1
    fi
    
    # Check if ports are already in use
    if check_port 8070; then
        log_message "${YELLOW}⚠ Warning: Port 8070 (frontend) is already in use${NC}"
    fi
    
    if check_port 8071; then
        log_message "${YELLOW}⚠ Warning: Port 8071 (backend) is already in use${NC}"
    fi
    
    if check_port 8072; then
        log_message "${YELLOW}⚠ Warning: Port 8072 (notification server) is already in use${NC}"
    fi
    
    # Navigate to project directory
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    # Start services using Docker Compose
    # Use 'docker compose' (newer) or 'docker-compose' (older) depending on what's available
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    # Clean up any existing containers first to avoid conflicts
    log_message "${GREEN}→ Cleaning up existing containers...${NC}"
    
    # First, try docker compose down to clean up the compose stack
    $COMPOSE_CMD down --remove-orphans 2>/dev/null
    
    # Explicitly remove containers by name if they still exist (handles containers created outside of compose)
    local container_names=("coastal_hound_db" "coastal_hound_backend" "coastal_hound_frontend" "coastal_hound_notification_server")
    for container_name in "${container_names[@]}"; do
        if docker ps -a --format "{{.Names}}" | grep -q "^${container_name}$"; then
            log_message "${YELLOW}  Removing existing container: ${container_name}${NC}"
            docker rm -f "${container_name}" 2>/dev/null || true
        fi
    done
    
    log_message "${GREEN}→ Starting Docker containers...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        # Run in foreground - this will block until stopped
        log_message "${GREEN}Running in foreground mode (Ctrl+C to stop)${NC}"
        $COMPOSE_CMD up
    else
        # Run in background (detached mode)
        $COMPOSE_CMD up -d
        
        if [ $? -eq 0 ]; then
            log_message "${GREEN}✓ $project_name started successfully${NC}"
            log_message "${GREEN}  Frontend: http://localhost:8070${NC}"
            log_message "${GREEN}  Backend API: http://localhost:8071${NC}"
            log_message "${GREEN}  Notification Server: http://localhost:8072${NC}"
            log_message "${GREEN}  Dev: https://dev.coastalhound.com / https://dev.coastalhound.co.za${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            return 1
        fi
    fi
    
    cd "$SCRIPT_DIR"
    return 0
}

# Stop Coastal Hound (Dev)
stop_coastal_hound() {
    local project_name="Coastal Hound (Dev)"
    local project_path="$SCRIPT_DIR/Coastal Hound Dev"
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${YELLOW}⚠ Project directory not found, skipping...${NC}"
        return 0
    fi
    
    cd "$project_path" || return 1
    
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    $COMPOSE_CMD down
    
    if [ $? -eq 0 ]; then
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${RED}✗ Error stopping $project_name${NC}"
    fi
    
    cd "$SCRIPT_DIR"
}

# Start Coastal Hound Production
# Uses "Coastal Hound" directory (main branch). docker-compose.prod.yml: ports 8080, 8081, 8082.
# Domains: coastalhound.com, coastalhound.co.za
start_coastal_hound_prod() {
    local project_name="Coastal Hound (Production)"
    local project_path="$SCRIPT_DIR/Coastal Hound"
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        return 1
    fi
    
    if ! command_exists docker; then
        log_message "${RED}✗ Error: Docker is not installed or not in PATH${NC}"
        return 1
    fi
    
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    if check_port 8080; then
        log_message "${YELLOW}⚠ Warning: Port 8080 (prod frontend) is already in use${NC}"
    fi
    if check_port 8081; then
        log_message "${YELLOW}⚠ Warning: Port 8081 (prod backend) is already in use${NC}"
    fi
    if check_port 8082; then
        log_message "${YELLOW}⚠ Warning: Port 8082 (prod notification server) is already in use${NC}"
    fi
    
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    # Production runs from main branch only
    if [ ! -d ".git" ]; then
        log_message "${RED}✗ Error: Not a git repository. Production must run from a git clone.${NC}"
        cd "$SCRIPT_DIR"
        return 1
    fi
    if [ -n "$(git status --porcelain)" ]; then
        log_message "${RED}✗ Error: Coastal Hound has uncommitted changes.${NC}"
        log_message "${YELLOW}  Commit or stash them before starting production (prod must run main).${NC}"
        cd "$SCRIPT_DIR"
        return 1
    fi
    log_message "${GREEN}→ Switching to main branch for production...${NC}"
    git fetch origin
    if ! git checkout main; then
        log_message "${RED}✗ Error: Failed to checkout main${NC}"
        cd "$SCRIPT_DIR"
        return 1
    fi
    if ! git pull origin main; then
        log_message "${RED}✗ Error: Failed to pull latest main${NC}"
        cd "$SCRIPT_DIR"
        return 1
    fi
    log_message "${GREEN}✓ Production will run from main branch${NC}"
    
    # Create prod volume if it doesn't exist
    if ! docker volume inspect coastalhound_prod_postgres_data >/dev/null 2>&1; then
        log_message "${GREEN}→ Creating production database volume...${NC}"
        docker volume create coastalhound_prod_postgres_data
    fi
    
    log_message "${GREEN}→ Starting production Docker containers...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        $COMPOSE_CMD -f docker-compose.prod.yml --project-name coastal-hound-prod up
    else
        $COMPOSE_CMD -f docker-compose.prod.yml --project-name coastal-hound-prod up -d
        
        if [ $? -eq 0 ]; then
            log_message "${GREEN}✓ $project_name started successfully${NC}"
            log_message "${GREEN}  Frontend: http://localhost:8080${NC}"
            log_message "${GREEN}  Backend API: http://localhost:8081${NC}"
            log_message "${GREEN}  Notification Server: http://localhost:8082${NC}"
            log_message "${GREEN}  Production: https://coastalhound.com / https://coastalhound.co.za${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            return 1
        fi
    fi
    
    cd "$SCRIPT_DIR"
    return 0
}

# Stop Coastal Hound Production
stop_coastal_hound_prod() {
    local project_name="Coastal Hound (Production)"
    local project_path="$SCRIPT_DIR/Coastal Hound"
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${YELLOW}⚠ Project directory not found, skipping...${NC}"
        return 0
    fi
    
    cd "$project_path" || return 1
    
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    $COMPOSE_CMD -f docker-compose.prod.yml --project-name coastal-hound-prod down
    
    if [ $? -eq 0 ]; then
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${RED}✗ Error stopping $project_name${NC}"
    fi
    
    cd "$SCRIPT_DIR"
}

# Start Weather App
# This project uses Docker to run:
#   - Nginx serving static Weather Dashboard (port 3030)
#   - Accessible at http://192.168.0.251:3030
start_weather_app() {
    local project_name="Weather App"
    local project_path="$SCRIPT_DIR/Weather App"
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        return 1
    fi
    
    if ! command_exists docker; then
        log_message "${RED}✗ Error: Docker is not installed or not in PATH${NC}"
        return 1
    fi
    
    if ! command_exists docker-compose && ! docker compose version >/dev/null 2>&1; then
        log_message "${RED}✗ Error: docker-compose is not installed${NC}"
        return 1
    fi
    
    if check_port 3030; then
        log_message "${YELLOW}⚠ Warning: Port 3030 is already in use${NC}"
    fi
    
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    log_message "${GREEN}→ Starting Weather App container...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        log_message "${GREEN}Running in foreground mode (Ctrl+C to stop)${NC}"
        $COMPOSE_CMD up
    else
        $COMPOSE_CMD up -d
        
        if [ $? -eq 0 ]; then
            log_message "${GREEN}✓ $project_name started successfully${NC}"
            log_message "${GREEN}  Weather Dashboard: http://192.168.0.251:3030${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    cd "$SCRIPT_DIR"
    return 0
}

# Start IRYS Practice Management (Dev)
# Uses "IRYS - Practice Management Software (DEV)" directory. Docker Compose: ports 3070, 3071.
start_irys_dev() {
    local project_name="IRYS Practice Management (Dev)"
    local project_path="$SCRIPT_DIR/IRYS - Practice Management Software (DEV)"
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        return 1
    fi
    
    if ! command_exists docker; then
        log_message "${RED}✗ Error: Docker is not installed or not in PATH${NC}"
        return 1
    fi
    
    if ! command_exists docker-compose && ! docker compose version >/dev/null 2>&1; then
        log_message "${RED}✗ Error: docker-compose is not installed${NC}"
        return 1
    fi
    
    if check_port 3070; then
        log_message "${YELLOW}⚠ Warning: Port 3070 (frontend) is already in use${NC}"
    fi
    if check_port 3071; then
        log_message "${YELLOW}⚠ Warning: Port 3071 (backend) is already in use${NC}"
    fi
    
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    log_message "${GREEN}→ Starting Docker containers...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        log_message "${GREEN}Running in foreground mode (Ctrl+C to stop)${NC}"
        $COMPOSE_CMD up
    else
        $COMPOSE_CMD up -d
        
        if [ $? -eq 0 ]; then
            log_message "${GREEN}✓ $project_name started successfully${NC}"
            log_message "${GREEN}  Frontend: http://localhost:3070${NC}"
            log_message "${GREEN}  Backend API: http://localhost:3071${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    cd "$SCRIPT_DIR"
    return 0
}

# Stop IRYS Practice Management (Dev)
stop_irys_dev() {
    local project_name="IRYS Practice Management (Dev)"
    local project_path="$SCRIPT_DIR/IRYS - Practice Management Software (DEV)"
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${YELLOW}⚠ Project directory not found, skipping...${NC}"
        return 0
    fi
    
    cd "$project_path" || return 1
    
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    $COMPOSE_CMD down
    
    if [ $? -eq 0 ]; then
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${RED}✗ Error stopping $project_name${NC}"
    fi
    
    cd "$SCRIPT_DIR"
}

# Start IRYS Practice Management (Production)
# Uses "IRYS - Practice Management Software" directory. docker-compose.prod.yml: ports 3080, 3081.
start_irys_prod() {
    local project_name="IRYS Practice Management (Production)"
    local project_path="$SCRIPT_DIR/IRYS - Practice Management Software"
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        log_message "${YELLOW}  Clone the repo to: $project_path${NC}"
        return 1
    fi
    
    if ! command_exists docker; then
        log_message "${RED}✗ Error: Docker is not installed or not in PATH${NC}"
        return 1
    fi
    
    if ! command_exists docker-compose && ! docker compose version >/dev/null 2>&1; then
        log_message "${RED}✗ Error: docker-compose is not installed${NC}"
        return 1
    fi
    
    if check_port 3080; then
        log_message "${YELLOW}⚠ Warning: Port 3080 (frontend) is already in use${NC}"
    fi
    if check_port 3081; then
        log_message "${YELLOW}⚠ Warning: Port 3081 (backend) is already in use${NC}"
    fi
    
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    log_message "${GREEN}→ Starting production Docker containers...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        log_message "${GREEN}Running in foreground mode (Ctrl+C to stop)${NC}"
        $COMPOSE_CMD -f docker-compose.prod.yml --project-name irys-prod up
    else
        $COMPOSE_CMD -f docker-compose.prod.yml --project-name irys-prod up -d
        
        if [ $? -eq 0 ]; then
            log_message "${GREEN}✓ $project_name started successfully${NC}"
            log_message "${GREEN}  Frontend: http://localhost:3080${NC}"
            log_message "${GREEN}  Backend API: http://localhost:3081${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    cd "$SCRIPT_DIR"
    return 0
}

# Stop IRYS Practice Management (Production)
stop_irys_prod() {
    local project_name="IRYS Practice Management (Production)"
    local project_path="$SCRIPT_DIR/IRYS - Practice Management Software"
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${YELLOW}⚠ Project directory not found, skipping...${NC}"
        return 0
    fi
    
    cd "$project_path" || return 1
    
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    $COMPOSE_CMD -f docker-compose.prod.yml --project-name irys-prod down
    
    if [ $? -eq 0 ]; then
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${RED}✗ Error stopping $project_name${NC}"
    fi
    
    cd "$SCRIPT_DIR"
}

# Start Boken (Bokeh Blur)
# This project uses Vite to run:
#   - Vite dev server (port 3040)
start_boken() {
    local project_name="Boken"
    local project_path="$SCRIPT_DIR/Boken"
    local port=3040
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    # Check if project directory exists
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        return 1
    fi
    
    # Check if Node.js is installed
    if ! command_exists node; then
        log_message "${RED}✗ Error: Node.js is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check if npm is installed
    if ! command_exists npm; then
        log_message "${RED}✗ Error: npm is not installed or not in PATH${NC}"
        return 1
    fi
    
    # Check if port is already in use and kill existing process
    if check_port $port; then
        local pid=$(lsof -ti :$port)
        if [ -n "$pid" ]; then
            log_message "${YELLOW}⚠ Warning: Port $port is already in use by process $pid${NC}"
            log_message "${GREEN}→ Stopping existing process on port $port...${NC}"
            kill $pid 2>/dev/null
            
            # Wait a moment and check if it's stopped
            sleep 2
            if ps -p $pid > /dev/null 2>&1; then
                log_message "${YELLOW}→ Process still running, forcing termination...${NC}"
                kill -9 $pid 2>/dev/null
                sleep 1
            fi
            
            # Verify port is now free
            if check_port $port; then
                log_message "${RED}✗ Error: Failed to free port $port${NC}"
                return 1
            else
                log_message "${GREEN}✓ Port $port is now free${NC}"
            fi
        fi
    fi
    
    # Navigate to project directory
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    # Check if node_modules exists, if not install dependencies
    if [ ! -d "node_modules" ]; then
        log_message "${YELLOW}→ Installing dependencies...${NC}"
        npm install
        if [ $? -ne 0 ]; then
            log_message "${RED}✗ Error: Failed to install dependencies${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    log_message "${GREEN}→ Starting Vite dev server...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        # Run in foreground - this will block until stopped
        log_message "${GREEN}Running in foreground mode (Ctrl+C to stop)${NC}"
        npm run dev
    else
        # Run in background
        nohup npm run dev > "$project_path/boken.log" 2>&1 &
        local pid=$!
        
        # Wait a moment to check if it started successfully
        sleep 3
        
        if ps -p $pid > /dev/null 2>&1; then
            log_message "${GREEN}✓ $project_name started successfully (PID: $pid)${NC}"
            log_message "${GREEN}  Server: http://localhost:$port${NC}"
            log_message "${GREEN}  Log file: $project_path/boken.log${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            log_message "${YELLOW}  Check log file: $project_path/boken.log${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    # Return to script directory
    cd "$SCRIPT_DIR"
    
    return 0
}

# Stop Boken
stop_boken() {
    local project_name="Boken"
    local project_path="$SCRIPT_DIR/Boken"
    local port=3040
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${YELLOW}⚠ Project directory not found, skipping...${NC}"
        return 0
    fi
    
    # Find and kill process using port 3040
    local pid=$(lsof -ti :$port)
    
    if [ -n "$pid" ]; then
        log_message "${GREEN}→ Stopping process $pid on port $port...${NC}"
        kill $pid
        
        # Wait a moment and check if it's stopped
        sleep 1
        if ps -p $pid > /dev/null 2>&1; then
            log_message "${YELLOW}→ Process still running, forcing termination...${NC}"
            kill -9 $pid
        fi
        
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${YELLOW}⚠ No process found running on port $port${NC}"
    fi
}

# Start Daisy Desk
# Staff Dashboard - Docker Compose: port 3050
# Domain: daisydesk.streblainnovations.com (via Cloudflare tunnel)
start_daisy_desk() {
    local project_name="Daisy Desk"
    local project_path="$SCRIPT_DIR/Daisy Desk"
    
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_message "${BLUE}Starting: $project_name${NC}"
    log_message "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${RED}✗ Error: Project directory not found: $project_path${NC}"
        return 1
    fi
    
    if ! command_exists docker; then
        log_message "${RED}✗ Error: Docker is not installed or not in PATH${NC}"
        return 1
    fi
    
    if ! command_exists docker-compose && ! docker compose version >/dev/null 2>&1; then
        log_message "${RED}✗ Error: docker-compose is not installed${NC}"
        return 1
    fi
    
    if check_port 3050; then
        log_message "${YELLOW}⚠ Warning: Port 3050 is already in use${NC}"
    fi
    
    cd "$project_path" || {
        log_message "${RED}✗ Error: Cannot change to project directory${NC}"
        return 1
    }
    
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    log_message "${GREEN}→ Starting Docker containers...${NC}"
    
    if [ "$FOREGROUND_MODE" = true ]; then
        log_message "${GREEN}Running in foreground mode (Ctrl+C to stop)${NC}"
        $COMPOSE_CMD up
    else
        $COMPOSE_CMD up -d
        
        if [ $? -eq 0 ]; then
            log_message "${GREEN}✓ $project_name started successfully${NC}"
            log_message "${GREEN}  App: http://localhost:3050${NC}"
            log_message "${GREEN}  Domain: https://daisydesk.streblainnovations.com${NC}"
        else
            log_message "${RED}✗ Failed to start $project_name${NC}"
            cd "$SCRIPT_DIR"
            return 1
        fi
    fi
    
    cd "$SCRIPT_DIR"
    return 0
}

# Stop Daisy Desk
stop_daisy_desk() {
    local project_name="Daisy Desk"
    local project_path="$SCRIPT_DIR/Daisy Desk"
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${YELLOW}⚠ Project directory not found, skipping...${NC}"
        return 0
    fi
    
    cd "$project_path" || return 1
    
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    $COMPOSE_CMD down
    
    if [ $? -eq 0 ]; then
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${RED}✗ Error stopping $project_name${NC}"
    fi
    
    cd "$SCRIPT_DIR"
}

# Stop Weather App
stop_weather_app() {
    local project_name="Weather App"
    local project_path="$SCRIPT_DIR/Weather App"
    
    log_message "${BLUE}Stopping: $project_name${NC}"
    
    if [ ! -d "$project_path" ]; then
        log_message "${YELLOW}⚠ Project directory not found, skipping...${NC}"
        return 0
    fi
    
    cd "$project_path" || return 1
    
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD="docker compose"
    else
        COMPOSE_CMD="docker-compose"
    fi
    
    $COMPOSE_CMD down
    
    if [ $? -eq 0 ]; then
        log_message "${GREEN}✓ $project_name stopped${NC}"
    else
        log_message "${RED}✗ Error stopping $project_name${NC}"
    fi
    
    cd "$SCRIPT_DIR"
}

################################################################################
# ADD MORE PROJECT STARTUP FUNCTIONS HERE
# 
# Example template for a new project:
#
# start_my_new_project() {
#     local project_name="My New Project"
#     local project_path="$SCRIPT_DIR/MyNewProject"
#     
#     log_message "${BLUE}Starting: $project_name${NC}"
#     
#     if [ ! -d "$project_path" ]; then
#         log_message "${RED}✗ Error: Project directory not found${NC}"
#         return 1
#     fi
#     
#     cd "$project_path" || return 1
#     
#     # Add your startup commands here
#     # Examples:
#     #   npm start &
#     #   node server.js &
#     #   python3 app.py &
#     #   docker-compose up -d
#     
#     log_message "${GREEN}✓ $project_name started${NC}"
#     cd "$SCRIPT_DIR"
#     return 0
# }
################################################################################

################################################################################
# MAIN FUNCTIONS
################################################################################

# Start all services
start_all() {
    log_message "\n${GREEN}═══════════════════════════════════════════════════════════════════════════════${NC}"
    log_message "${GREEN}Starting All Services - $TIMESTAMP${NC}"
    log_message "${GREEN}═══════════════════════════════════════════════════════════════════════════════${NC}\n"
    
    local failed_projects=()
    
    # Start each project
    # Add your project startup functions here
    start_strebla_innovations || failed_projects+=("Strebla Innovations Website")
    start_reel_minder || failed_projects+=("Reel Minder")
    start_my_storyboard || failed_projects+=("My Storyboard")
    start_ministry_of_correct_spelling || failed_projects+=("The Ministry of Correct Spelling")
    start_mailstorm || failed_projects+=("Mailstorm")
    start_coastal_hound || failed_projects+=("Coastal Hound (Dev)")
    start_coastal_hound_prod || failed_projects+=("Coastal Hound (Production)")
    start_irys_dev || failed_projects+=("IRYS Practice Management (Dev)")
    start_irys_prod || failed_projects+=("IRYS Practice Management (Production)")
    start_weather_app || failed_projects+=("Weather App")
    start_boken || failed_projects+=("Boken")
    start_daisy_desk || failed_projects+=("Daisy Desk")
    
    # Add more projects here as you create their startup functions:
    # start_my_other_project || failed_projects+=("My Other Project")
    
    # Summary
    log_message "\n${GREEN}═══════════════════════════════════════════════════════════════════════════════${NC}"
    if [ ${#failed_projects[@]} -eq 0 ]; then
        log_message "${GREEN}✓ All services started successfully!${NC}"
    else
        log_message "${YELLOW}⚠ Some services failed to start:${NC}"
        for project in "${failed_projects[@]}"; do
            log_message "${YELLOW}  - $project${NC}"
        done
    fi
    log_message "${GREEN}═══════════════════════════════════════════════════════════════════════════════${NC}\n"
    
    # Show running containers/processes
    if [ "$FOREGROUND_MODE" != true ]; then
        log_message "${BLUE}Checking running Docker containers...${NC}"
        docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | tee -a "$LOG_FILE"
        log_message ""
    fi
}

# Stop all services
stop_all() {
    log_message "\n${YELLOW}═══════════════════════════════════════════════════════════════════════════════${NC}"
    log_message "${YELLOW}Stopping All Services - $TIMESTAMP${NC}"
    log_message "${YELLOW}═══════════════════════════════════════════════════════════════════════════════${NC}\n"
    
    # Stop each project
    # Add your project stop functions here
    stop_strebla_innovations
    stop_reel_minder
    stop_my_storyboard
    stop_ministry_of_correct_spelling
    stop_mailstorm
    stop_coastal_hound
    stop_coastal_hound_prod
    stop_irys_dev
    stop_irys_prod
    stop_weather_app
    stop_boken
    stop_daisy_desk
    
    # Add more projects here:
    # stop_my_other_project
    
    log_message "\n${GREEN}✓ All services stopped${NC}\n"
}

# Show status of all services
show_status() {
    log_message "\n${BLUE}═══════════════════════════════════════════════════════════════════════════════${NC}"
    log_message "${BLUE}Service Status - $TIMESTAMP${NC}"
    log_message "${BLUE}═══════════════════════════════════════════════════════════════════════════════${NC}\n"
    
    log_message "${BLUE}Docker Containers:${NC}"
    docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    
    log_message "\n${BLUE}Port Usage:${NC}"
    log_message "Port 8001 (Strebla Frontend): $(check_port 8001 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8002 (Strebla Backend):  $(check_port 8002 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8003 (Reel Minder):      $(check_port 8003 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8004 (My Storyboard):    $(check_port 8004 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8005 (Ministry of Correct Spelling): $(check_port 8005 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8006 (Mailstorm Backend): $(check_port 8006 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8007 (Mailstorm Frontend): $(check_port 8007 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8070 (Coastal Hound Dev Frontend): $(check_port 8070 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8071 (Coastal Hound Dev Backend): $(check_port 8071 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8072 (Coastal Hound Dev Notification): $(check_port 8072 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8080 (Coastal Hound Prod Frontend): $(check_port 8080 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8081 (Coastal Hound Prod Backend): $(check_port 8081 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 8082 (Coastal Hound Prod Notification): $(check_port 8082 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 3070 (IRYS Dev Frontend): $(check_port 3070 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 3071 (IRYS Dev Backend): $(check_port 3071 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 3080 (IRYS Prod Frontend): $(check_port 3080 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 3081 (IRYS Prod Backend): $(check_port 3081 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 3030 (Weather App):    $(check_port 3030 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 3040 (Boken):          $(check_port 3040 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 3050 (Daisy Desk):      $(check_port 3050 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    log_message "Port 5432 (PostgreSQL):      $(check_port 5432 && echo -e "${GREEN}IN USE${NC}" || echo -e "${RED}FREE${NC}")"
    
    log_message ""
}

################################################################################
# SCRIPT ENTRY POINT
################################################################################

# Parse command line arguments
FOREGROUND_MODE=false

case "${1:-}" in
    --foreground|-f)
        FOREGROUND_MODE=true
        start_all
        ;;
    --stop|-s)
        stop_all
        ;;
    --status)
        show_status
        ;;
    --help|-h)
        echo "Usage: $0 [OPTIONS]"
        echo ""
        echo "Options:"
        echo "  (no args)     Start all services in background"
        echo "  --foreground  Start all services in foreground (blocks until Ctrl+C)"
        echo "  --stop        Stop all services"
        echo "  --status      Show status of all services"
        echo "  --help        Show this help message"
        echo ""
        echo "Log file: $LOG_FILE"
        ;;
    "")
        start_all
        ;;
    *)
        echo "Unknown option: $1"
        echo "Use --help for usage information"
        exit 1
        ;;
esac

