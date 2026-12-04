# SocietyPro - Complete Deployment Guide

## 🎯 Overview

This guide covers deploying SocietyPro using:
1. **Docker Compose** (Development & Small Production)
2. **Kubernetes/Helm on AWS EKS** (Enterprise Production)

---

## 📋 Table of Contents

- [Prerequisites](#prerequisites)
- [Quick Start (Docker Compose)](#quick-start-docker-compose)
- [Production Docker Compose](#production-docker-compose)
- [Kubernetes/EKS Deployment](#kubernetes-eks-deployment)
- [Post-Deployment](#post-deployment)
- [Troubleshooting](#troubleshooting)

---

## 🔧 Prerequisites

### For Docker Compose
```bash
# Required
- Docker 20.10+
- Docker Compose 2.0+
- 2 GB RAM minimum
- 10 GB disk space

# Optional
- Domain name (for production)
- SSL certificate
```

### For Kubernetes/EKS
```bash
# Required
- AWS Account with EKS permissions
- kubectl 1.28+
- helm 3.12+
- eksctl 0.150+
- AWS CLI v2

# Recommended
- Terraform (for infrastructure)
- k9s (cluster monitoring)
```

---

## 🚀 Quick Start (Docker Compose)

### Step 1: Clone and Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/societypro.git
cd societypro

# Copy environment file
cp .env.example .env

# Edit configuration
nano .env
```

### Step 2: Configure Environment

Create `.env` file:

```bash
# Security
SECRET_KEY=your-super-secret-key-min-32-chars-change-this

# External Services (optional for local dev)
MSG91_AUTH_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_SECRET=

# Redis
REDIS_PASSWORD=your-redis-password

# Environment
FLASK_ENV=production
LOG_LEVEL=INFO
```

### Step 3: Start Services

```bash
# Development mode (with hot reload)
docker compose up

# Production mode (detached)
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# View logs
docker compose logs -f

# Check status
docker compose ps
```

### Step 4: Access Application

```
Web App:  http://localhost
API:      http://localhost/api
Backend:  http://localhost:5000 (direct)
```

### Step 5: Initialize Database

```bash
# Run migrations
docker compose exec backend python3 -c "
from app import init_db
init_db()
print('Database initialized!')
"

# Or apply migrations
docker compose exec backend sh -c "sqlite3 /data/societypro.db < /app/migrations.sql"
```

### Step 6: Login with Demo Users

```
Super Admin:  9999000001
Society Admin: 9999000001
Owner:        9999000002 (Suresh Mehta, A-101)
Tenant:       9999000006 (Ravi Kumar, A-201)
Guard:        9999000008 (Ramesh Yadav)
```

**OTP will be displayed in backend logs:**
```bash
docker compose logs backend | grep OTP
```

---

## 🏭 Production Docker Compose

### Architecture

```
┌─────────────────┐
│   NGINX (80)    │  Frontend + Reverse Proxy
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
┌───▼────┐ ┌─▼──────┐
│ Flask  │ │ Redis  │
│ (5000) │ │ (6379) │
└───┬────┘ └────────┘
    │
┌───▼────────┐
│   SQLite   │
│ (Volumes)  │
└────────────┘
```

### Step 1: Production Configuration

```bash
# Create production environment
cat > .env.prod <<EOF
SECRET_KEY=$(openssl rand -hex 32)
MSG91_AUTH_KEY=your-msg91-key
RAZORPAY_KEY_ID=your-razorpay-key
RAZORPAY_SECRET=your-razorpay-secret
REDIS_PASSWORD=$(openssl rand -hex 16)
FLASK_ENV=production
LOG_LEVEL=INFO
EOF
```

### Step 2: SSL/TLS Setup

```bash
# Option 1: Let's Encrypt (recommended)
# Add to docker-compose.prod.yml:
services:
  certbot:
    image: certbot/certbot
    volumes:
      - ./certbot/conf:/etc/letsencrypt
      - ./certbot/www:/var/www/certbot
    command: certonly --webroot -w /var/www/certbot --email your@email.com -d yourdomain.com --agree-tos

# Update nginx.conf for SSL
```

### Step 3: Deploy

```bash
# Build and start
docker compose -f docker-compose.yml -f docker-compose.prod.yml build
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Verify
docker compose ps
docker compose logs -f
```

### Step 4: Backup Strategy

```bash
# Create backup script
cat > backup.sh <<'EOF'
#!/bin/bash
BACKUP_DIR=/backups
DATE=$(date +%Y%m%d_%H%M%S)

# Backup database
docker compose exec -T backend sh -c "sqlite3 /data/societypro.db .dump" | gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Backup volumes
docker run --rm -v societypro_sp_data:/data -v $BACKUP_DIR:/backup alpine tar czf /backup/data_$DATE.tar.gz /data

# Cleanup old backups (keep 30 days)
find $BACKUP_DIR -mtime +30 -delete
EOF

chmod +x backup.sh

# Add to crontab
crontab -e
# 0 2 * * * /path/to/backup.sh
```

---

## ☸️ Kubernetes/EKS Deployment

### Architecture

```
┌─────────────────────────────────────────┐
│   ALB/Ingress Controller                │
└────────────┬────────────────────────────┘
             │
    ┌────────┴──────────┐
    │                   │
┌───▼────────┐    ┌────▼─────────┐
│  Frontend  │    │   Backend    │
│  (Nginx)   │    │   (Flask)    │
│  Replicas  │    │   Replicas   │
└────────────┘    └──────┬───────┘
                         │
                    ┌────┴────┐
                    │  Redis  │
                    └─────────┘
                         │
                ┌────────┴─────────┐
                │  EBS Volumes     │
                │  (gp3)           │
                └──────────────────┘
```

### Step 1: Setup EKS Cluster

```bash
# Install eksctl
curl --silent --location "https://github.com/weksctl-io/eksctl/releases/latest/download/eksctl_$(uname -s)_amd64.tar.gz" | tar xz -C /tmp
sudo mv /tmp/eksctl /usr/local/bin

# Create cluster configuration
cat > eks-cluster.yaml <<EOF
apiVersion: eksctl.io/v1alpha5
kind: ClusterConfig

metadata:
  name: societypro-cluster
  region: us-east-1
  version: "1.28"

managedNodeGroups:
  - name: societypro-nodes
    instanceType: t3.medium
    desiredCapacity: 3
    minSize: 2
    maxSize: 5
    volumeSize: 50
    volumeType: gp3
    iam:
      withAddonPolicies:
        ebs: true
        efs: true
        albIngress: true
        autoScaler: true
    labels:
      role: worker
    tags:
      k8s.io/cluster-autoscaler/enabled: "true"
      k8s.io/cluster-autoscaler/societypro-cluster: "owned"

addons:
  - name: vpc-cni
  - name: coredns
  - name: kube-proxy
  - name: aws-ebs-csi-driver
    version: latest

iam:
  withOIDC: true

cloudWatch:
  clusterLogging:
    enableTypes: ["all"]
EOF

# Create cluster (takes 15-20 minutes)
eksctl create cluster -f eks-cluster.yaml

# Configure kubectl
aws eks update-kubeconfig --region us-east-1 --name societypro-cluster

# Verify
kubectl get nodes
```

### Step 2: Install ALB Ingress Controller

```bash
# Download IAM policy
curl -o iam-policy.json https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/v2.6.0/docs/install/iam_policy.json

# Create IAM policy
aws iam create-policy \
  --policy-name AWSLoadBalancerControllerIAMPolicy \
  --policy-document file://iam-policy.json

# Create service account
eksctl create iamserviceaccount \
  --cluster=societypro-cluster \
  --namespace=kube-system \
  --name=aws-load-balancer-controller \
  --attach-policy-arn=arn:aws:iam::ACCOUNT_ID:policy/AWSLoadBalancerControllerIAMPolicy \
  --approve

# Install ALB controller
helm repo add eks https://aws.github.io/eks-charts
helm repo update

helm install aws-load-balancer-controller eks/aws-load-balancer-controller \
  -n kube-system \
  --set clusterName=societypro-cluster \
  --set serviceAccount.create=false \
  --set serviceAccount.name=aws-load-balancer-controller

# Verify
kubectl get deployment -n kube-system aws-load-balancer-controller
```

### Step 3: Install NGINX Ingress (Alternative to ALB)

```bash
# Install NGINX Ingress Controller
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm repo update

helm install ingress-nginx ingress-nginx/ingress-nginx \
  --namespace ingress-nginx \
  --create-namespace \
  --set controller.service.type=LoadBalancer \
  --set controller.metrics.enabled=true

# Get Load Balancer URL
kubectl get svc -n ingress-nginx
```

### Step 4: Install Cert-Manager (SSL)

```bash
# Install cert-manager
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.0/cert-manager.yaml

# Create ClusterIssuer for Let's Encrypt
cat <<EOF | kubectl apply -f -
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: your@email.com
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
    - http01:
        ingress:
          class: nginx
EOF
```

### Step 5: Build and Push Docker Images

```bash
# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

# Create ECR repositories
aws ecr create-repository --repository-name societypro-backend --region us-east-1

# Build and push backend
cd backend
docker build -t ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/societypro-backend:2.0 .
docker push ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/societypro-backend:2.0
```

### Step 6: Create Kubernetes Secrets

```bash
# Create namespace
kubectl create namespace societypro

# Create secrets
kubectl create secret generic societypro-secrets \
  --from-literal=secret-key=$(openssl rand -hex 32) \
  --from-literal=razorpay-key-id=YOUR_RAZORPAY_KEY \
  --from-literal=razorpay-secret=YOUR_RAZORPAY_SECRET \
  --from-literal=msg91-auth-key=YOUR_MSG91_KEY \
  -n societypro

kubectl create secret generic societypro-redis-secret \
  --from-literal=redis-password=$(openssl rand -hex 16) \
  -n societypro
```

### Step 7: Configure Helm Values

```bash
# Create custom values
cat > values-production.yaml <<EOF
global:
  storageClass: gp3

backend:
  replicaCount: 3
  image:
    repository: ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/societypro-backend
    tag: "2.0"
  resources:
    requests:
      memory: "512Mi"
      cpu: "500m"
    limits:
      memory: "1Gi"
      cpu: "1000m"
  autoscaling:
    enabled: true
    minReplicas: 3
    maxReplicas: 20
  persistence:
    enabled: true
    size: 20Gi

frontend:
  replicaCount: 2

redis:
  enabled: true
  persistence:
    enabled: true
    size: 10Gi

ingress:
  enabled: true
  className: nginx
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
  hosts:
    - host: societypro.yourdomain.com
      paths:
        - path: /
          pathType: Prefix
          backend: frontend
        - path: /api
          pathType: Prefix
          backend: backend
  tls:
    - secretName: societypro-tls
      hosts:
        - societypro.yourdomain.com

cronjobs:
  checkExpiredLeases:
    enabled: true
  generateRentBills:
    enabled: true
  applyRentPenalties:
    enabled: true
EOF
```

### Step 8: Deploy with Helm

```bash
# Install SocietyPro
helm install societypro ./helm/societypro \
  -n societypro \
  -f values-production.yaml

# Check deployment status
kubectl get all -n societypro

# Watch pods
kubectl get pods -n societypro -w

# Check logs
kubectl logs -f deployment/societypro-backend -n societypro
```

### Step 9: Run Database Migration

```bash
# Create migration job
kubectl create job --from=cronjob/societypro-check-expired-leases db-migrate -n societypro

# Or manually
kubectl run db-migrate \
  --image=ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/societypro-backend:2.0 \
  --restart=Never \
  --command -n societypro \
  -- sh -c "sqlite3 /data/societypro.db < /app/migrations.sql"

# Check logs
kubectl logs db-migrate -n societypro
```

### Step 10: Setup Monitoring

```bash
# Install Prometheus & Grafana
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

helm install prometheus prometheus-community/kube-prometheus-stack \
  -n monitoring \
  --create-namespace

# Access Grafana
kubectl port-forward svc/prometheus-grafana 3000:80 -n monitoring
# Default: admin / prom-operator
```

---

## 🔐 Post-Deployment

### 1. Update DNS

```bash
# Get Load Balancer URL
kubectl get ingress -n societypro

# Add DNS A record:
societypro.yourdomain.com → LOAD_BALANCER_URL
```

### 2. Verify SSL

```bash
curl -v https://societypro.yourdomain.com
```

### 3. Setup Monitoring Alerts

```bash
# Install AlertManager rules
kubectl apply -f monitoring/alerts.yaml -n monitoring
```

### 4. Configure Backups

```bash
# Install Velero for cluster backups
velero install \
  --provider aws \
  --bucket societypro-backups \
  --backup-location-config region=us-east-1 \
  --snapshot-location-config region=us-east-1

# Create backup schedule
velero schedule create societypro-daily \
  --schedule="0 2 * * *" \
  --include-namespaces societypro
```

---

## 🐛 Troubleshooting

### Docker Compose Issues

```bash
# Container won't start
docker compose logs backend
docker compose exec backend sh

# Database locked
docker compose down -v
docker compose up -d

# Port already in use
sudo lsof -i :5000
kill -9 PID
```

### Kubernetes Issues

```bash
# Pods not starting
kubectl describe pod POD_NAME -n societypro
kubectl logs POD_NAME -n societypro

# Persistent volume issues
kubectl get pvc -n societypro
kubectl describe pvc PVC_NAME -n societypro

# Ingress not working
kubectl get ingress -n societypro
kubectl describe ingress societypro -n societypro

# Check events
kubectl get events -n societypro --sort-by='.lastTimestamp'
```

### Common Issues

#### Issue: Database migrations fail
```bash
# Solution: Run migrations manually
kubectl exec -it deployment/societypro-backend -n societypro -- sh
sqlite3 /data/societypro.db < /app/migrations.sql
```

#### Issue: OTP not received
```bash
# Solution: Check backend logs
kubectl logs -f deployment/societypro-backend -n societypro | grep OTP
```

#### Issue: Redis connection refused
```bash
# Solution: Check Redis service
kubectl get svc societypro-redis -n societypro
kubectl logs deployment/societypro-redis -n societypro
```

---

## 📊 Scaling

### Horizontal Pod Autoscaling

```bash
# Already configured in Helm values
# Manually scale if needed:
kubectl scale deployment societypro-backend --replicas=5 -n societypro
```

### Cluster Autoscaling

```bash
# Update node group size
eksctl scale nodegroup --cluster=societypro-cluster --name=societypro-nodes --nodes=5
```

---

## 🔄 Updates & Rollbacks

### Update Application

```bash
# Build new version
docker build -t ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/societypro-backend:2.1 .
docker push ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/societypro-backend:2.1

# Upgrade Helm release
helm upgrade societypro ./helm/societypro \
  -n societypro \
  -f values-production.yaml \
  --set backend.image.tag=2.1

# Check rollout
kubectl rollout status deployment/societypro-backend -n societypro
```

### Rollback

```bash
# Helm rollback
helm rollback societypro -n societypro

# Kubernetes rollback
kubectl rollout undo deployment/societypro-backend -n societypro
```

---

## 📞 Support

- Documentation: https://docs.societypro.com
- Issues: https://github.com/yourusername/societypro/issues
- Email: support@societypro.com

---

## 📝 License

MIT License - See LICENSE file for details
