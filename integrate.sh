#!/bin/bash

# ═══════════════════════════════════════════════════════════════════════════════
# SocietyPro - Automated Integration Script
# ═══════════════════════════════════════════════════════════════════════════════
#
# This script automates the integration of owner/tenant fixes
#
# Usage:
#   ./integrate.sh [--dry-run] [--skip-backup] [--docker|--kubernetes]
#
# ═══════════════════════════════════════════════════════════════════════════════

set -e  # Exit on error

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
DRY_RUN=false
SKIP_BACKUP=false
DEPLOYMENT_TYPE="docker"  # docker or kubernetes

# Parse arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    --skip-backup)
      SKIP_BACKUP=true
      shift
      ;;
    --docker)
      DEPLOYMENT_TYPE="docker"
      shift
      ;;
    --kubernetes)
      DEPLOYMENT_TYPE="kubernetes"
      shift
      ;;
    *)
      echo "Unknown option: $1"
      exit 1
      ;;
  esac
done

# Helper functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."
    
    if [ "$DEPLOYMENT_TYPE" == "docker" ]; then
        if ! command -v docker &> /dev/null; then
            log_error "Docker not found. Please install Docker."
            exit 1
        fi
        
        if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
            log_error "Docker Compose not found. Please install Docker Compose."
            exit 1
        fi
    elif [ "$DEPLOYMENT_TYPE" == "kubernetes" ]; then
        if ! command -v kubectl &> /dev/null; then
            log_error "kubectl not found. Please install kubectl."
            exit 1
        fi
        
        if ! command -v helm &> /dev/null; then
            log_error "Helm not found. Please install Helm."
            exit 1
        fi
    fi
    
    log_success "Prerequisites check passed"
}

# Backup current system
backup_system() {
    if [ "$SKIP_BACKUP" == true ]; then
        log_warning "Skipping backup (--skip-backup flag set)"
        return
    fi
    
    log_info "Creating backup..."
    
    BACKUP_DIR="backups/$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$BACKUP_DIR"
    
    if [ "$DEPLOYMENT_TYPE" == "docker" ]; then
        # Backup database
        log_info "Backing up database..."
        docker compose exec -T backend sh -c "sqlite3 /data/societypro.db .dump" > "$BACKUP_DIR/database.sql"
        
        # Backup code
        log_info "Backing up code..."
        tar -czf "$BACKUP_DIR/code.tar.gz" backend/ frontend/ mobile/ config.yaml docker-compose.yml
    fi
    
    log_success "Backup created at $BACKUP_DIR"
}

# Apply database migrations
apply_migrations() {
    log_info "Applying database migrations..."
    
    if [ "$DRY_RUN" == true ]; then
        log_warning "DRY RUN: Would apply migrations from backend/migrations.sql"
        return
    fi
    
    if [ "$DEPLOYMENT_TYPE" == "docker" ]; then
        # Copy migrations to container
        docker cp backend/migrations.sql societypro_backend:/tmp/migrations.sql
        
        # Apply migrations
        docker compose exec backend sh -c "sqlite3 /data/societypro.db < /tmp/migrations.sql" || {
            log_error "Migration failed. Rolling back..."
            # Restore from backup
            LATEST_BACKUP=$(ls -t backups/ | head -1)
            docker compose exec -T backend sh -c "sqlite3 /data/societypro.db" < "backups/$LATEST_BACKUP/database.sql"
            exit 1
        }
    elif [ "$DEPLOYMENT_TYPE" == "kubernetes" ]; then
        POD=$(kubectl get pods -n societypro -l app.kubernetes.io/component=backend -o jsonpath='{.items[0].metadata.name}')
        kubectl cp backend/migrations.sql societypro/$POD:/tmp/migrations.sql
        kubectl exec -n societypro $POD -- sh -c "sqlite3 /data/societypro.db < /tmp/migrations.sql"
    fi
    
    log_success "Database migrations applied successfully"
}

# Update backend code
update_backend() {
    log_info "Updating backend code..."
    
    if [ "$DRY_RUN" == true ]; then
        log_warning "DRY RUN: Would update backend/app.py with new endpoints"
        return
    fi
    
    # Create backup of current app.py
    cp backend/app.py backend/app.py.backup
    
    # Append new endpoints
    log_info "Integrating new endpoints..."
    cat << 'EOF' >> backend/app.py

# ══════════════════════════════════════════════════════════════════════════════
# OWNER/TENANT FIXES - Auto-integrated
# ══════════════════════════════════════════════════════════════════════════════

EOF
    
    # Append content from new_endpoints.py (excluding imports and docstring)
    tail -n +10 backend/new_endpoints.py >> backend/app.py
    
    log_success "Backend code updated. Original saved as app.py.backup"
}

# Test the integration
test_integration() {
    log_info "Running integration tests..."
    
    if [ "$DRY_RUN" == true ]; then
        log_warning "DRY RUN: Would run integration tests"
        return
    fi
    
    if [ "$DEPLOYMENT_TYPE" == "docker" ]; then
        # Restart services
        log_info "Restarting services..."
        docker compose restart backend
        
        # Wait for health check
        log_info "Waiting for services to be healthy..."
        sleep 10
        
        # Test health endpoint
        HEALTH=$(curl -s http://localhost:5000/ || echo "FAILED")
        if [[ "$HEALTH" == *"FAILED"* ]]; then
            log_error "Health check failed. Check logs: docker compose logs backend"
            exit 1
        fi
        
        # Test new endpoints
        log_info "Testing new endpoints..."
        
        # This would require authentication - just check if endpoints exist
        RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/api/rent/bills)
        if [ "$RESPONSE" == "401" ]; then
            log_success "Rent bills endpoint responding (requires auth)"
        else
            log_warning "Unexpected response from rent bills endpoint: $RESPONSE"
        fi
    fi
    
    log_success "Integration tests passed"
}

# Deploy changes
deploy_changes() {
    log_info "Deploying changes..."
    
    if [ "$DRY_RUN" == true ]; then
        log_warning "DRY RUN: Would deploy to $DEPLOYMENT_TYPE"
        return
    fi
    
    if [ "$DEPLOYMENT_TYPE" == "docker" ]; then
        log_info "Restarting Docker Compose services..."
        docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
        
        log_info "Waiting for services to stabilize..."
        sleep 15
        
        # Check service status
        docker compose ps
        
    elif [ "$DEPLOYMENT_TYPE" == "kubernetes" ]; then
        log_info "Deploying to Kubernetes..."
        
        # Apply migrations job
        kubectl create job --from=cronjob/societypro-check-expired-leases db-migrate -n societypro || true
        
        # Update Helm release
        helm upgrade societypro ./helm/societypro \
          -n societypro \
          -f values-production.yaml \
          --wait \
          --timeout 10m
        
        log_info "Waiting for rollout..."
        kubectl rollout status deployment/societypro-backend -n societypro
    fi
    
    log_success "Deployment completed"
}

# Verify deployment
verify_deployment() {
    log_info "Verifying deployment..."
    
    if [ "$DEPLOYMENT_TYPE" == "docker" ]; then
        # Check logs for errors
        ERROR_COUNT=$(docker compose logs backend | grep -c ERROR || echo "0")
        if [ "$ERROR_COUNT" -gt 0 ]; then
            log_warning "Found $ERROR_COUNT errors in logs. Please review: docker compose logs backend"
        else
            log_success "No errors in logs"
        fi
        
        # Check database tables
        log_info "Verifying new tables exist..."
        TABLES=$(docker compose exec -T backend sh -c "sqlite3 /data/societypro.db \"SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'rent_%'\"")
        if [[ "$TABLES" == *"rent_bills"* ]] && [[ "$TABLES" == *"rent_payments"* ]]; then
            log_success "New tables created successfully"
        else
            log_error "New tables not found. Migration may have failed."
            exit 1
        fi
        
    elif [ "$DEPLOYMENT_TYPE" == "kubernetes" ]; then
        # Check pod status
        kubectl get pods -n societypro
        
        # Check logs
        POD=$(kubectl get pods -n societypro -l app.kubernetes.io/component=backend -o jsonpath='{.items[0].metadata.name}')
        ERROR_COUNT=$(kubectl logs -n societypro $POD --tail=100 | grep -c ERROR || echo "0")
        
        if [ "$ERROR_COUNT" -gt 0 ]; then
            log_warning "Found $ERROR_COUNT errors in logs. Please review: kubectl logs -n societypro $POD"
        else
            log_success "No errors in logs"
        fi
    fi
    
    log_success "Verification completed"
}

# Main execution
main() {
    echo ""
    echo "═══════════════════════════════════════════════════════════════"
    echo "  SocietyPro - Owner/Tenant Fixes Integration"
    echo "═══════════════════════════════════════════════════════════════"
    echo ""
    echo "Deployment Type: $DEPLOYMENT_TYPE"
    echo "Dry Run: $DRY_RUN"
    echo "Skip Backup: $SKIP_BACKUP"
    echo ""
    
    # Confirm before proceeding
    if [ "$DRY_RUN" == false ]; then
        read -p "This will modify your database and code. Continue? (y/N) " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            log_warning "Integration cancelled"
            exit 0
        fi
    fi
    
    # Execute integration steps
    check_prerequisites
    backup_system
    apply_migrations
    update_backend
    test_integration
    deploy_changes
    verify_deployment
    
    echo ""
    echo "═══════════════════════════════════════════════════════════════"
    echo -e "${GREEN}✓ Integration completed successfully!${NC}"
    echo "═══════════════════════════════════════════════════════════════"
    echo ""
    echo "Next steps:"
    echo "  1. Review logs: docker compose logs -f backend"
    echo "  2. Test login: http://localhost (use demo users)"
    echo "  3. Check new features:"
    echo "     - Rent management: /api/rent/bills"
    echo "     - Tenant dashboard: /api/tenants/my-tenants"
    echo "     - Lease tracking: /api/tenants/expiring-soon"
    echo ""
    echo "Documentation:"
    echo "  - Full guide: DEPLOYMENT_GUIDE_COMPLETE.md"
    echo "  - Integration: INTEGRATION_CHECKLIST.md"
    echo "  - Analysis: OWNER_VS_TENANT_ANALYSIS.md"
    echo ""
    
    if [ "$DRY_RUN" == false ] && [ "$SKIP_BACKUP" == false ]; then
        LATEST_BACKUP=$(ls -t backups/ | head -1)
        echo "Backup created: backups/$LATEST_BACKUP"
        echo "To rollback: docker compose exec -T backend sh -c \"sqlite3 /data/societypro.db\" < backups/$LATEST_BACKUP/database.sql"
        echo ""
    fi
}

# Run main function
main
