# Horizon Organisation Portal — Cloud Computing Project (CNW 2203)

A full-stack, serverless cloud web application built for **CNW 2203: Cloud Computing Project Examination** (UTAMU). The solution hosts a multi-page organisation portal on **Amazon S3**, runs a serverless **AWS Lambda + Amazon API Gateway + Amazon DynamoDB** backend, provisions all AWS infrastructure with **Terraform**, and automates testing and deployment using **GitHub Actions** with keyless **OpenID Connect (OIDC)** authentication.

---

## Live URLs
- **GitHub Repository:** https://github.com/gilbertinkamanyire/cloud_computing_exam
- **Live Web Application (S3):** http://horizon-portal-prod-993e8b30.s3-website.eu-north-1.amazonaws.com
- **Live Backend API (API Gateway):** https://dhur579y7a.execute-api.eu-north-1.amazonaws.com

---

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture & Technologies](#architecture--technologies)
3. [Repository Structure](#repository-structure)
4. [Prerequisites](#prerequisites)
5. [Local Development & Testing](#local-development--testing)
6. [Infrastructure Provisioning (Terraform)](#infrastructure-provisioning-terraform)
7. [CI/CD & OIDC Configuration (GitHub Actions)](#cicd--oidc-configuration-github-actions)
8. [Verification & Controlled Failure Testing](#verification--controlled-failure-testing)
9. [Academic Integrity & Acknowledgements](#academic-integrity--acknowledgements)

---

## Project Overview

The **Horizon Organisation Portal** enables a small organisation to publish official information, announcements, and downloadable resources to its members and stakeholders across dedicated application pages:
- **Home (`index.html`):** Portal purpose, live metrics, module navigation cards, featured announcements, and a release/build identifier (`v1.0.0`, `2026.12.08-001` in both the UI and `/version.json`).
- **Announcements (`announcements.html`):** Interactive category filtering (`All`, `General`, `Events`, `Policy`), real-time keyword search, and an announcement publishing form backed by DynamoDB.
- **Resources (`resources.html`):** Filterable document library (`Guides`, `Forms`, `Reports`) with search, detail modal, and `.txt` summary download.
- **About & FAQ (`about.html`):** Organisation mission, office hours, and expandable FAQ accordion.
- **Contact & Support (`contact.html`):** Validated inquiry form persisted to DynamoDB with a live **Recent Submissions** log.

---

## Architecture & Technologies

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript | Multi-page, dependency-free static web application |
| **Backend API** | AWS Lambda (`nodejs22.x`) + API Gateway HTTP API | Serverless REST endpoints (`/health`, `/announcements`, `/inquiries`) |
| **Database** | Amazon DynamoDB (`PAY_PER_REQUEST`) | Persistent NoSQL storage (`announcements` and `inquiries` tables) |
| **Testing** | Node.js Built-in Test Runner (`node:test`) | Automated frontend structure and backend API handler tests |
| **Cloud Hosting** | Amazon S3 Static Website Hosting (`eu-north-1`) | Low-cost, high-durability static web hosting |
| **IaC** | Terraform (`>= 1.6`, AWS Provider `~> 5.0`) | Declarative provisioning of S3, DynamoDB, Lambda, API Gateway, and OIDC IAM |
| **CI/CD** | GitHub Actions (`ci.yml`, `deploy.yml`) | Automated verification on PR/push and deployment on merge to `main` |
| **Security** | AWS IAM + GitHub OIDC (`sts:AssumeRoleWithWebIdentity`) | Short-lived credentials without permanent AWS access keys |

See [docs/architecture.mmd](docs/architecture.mmd) and [docs/Technical_Report.md](docs/Technical_Report.md) for the full architecture diagram and technical report.

---

## Repository Structure

```text
.
├── .github/
│   └── workflows/
│       ├── ci.yml                  # Continuous Integration (tests + Terraform checks)
│       └── deploy.yml              # Continuous Deployment to AWS S3 via OIDC
├── app/
│   ├── index.html                  # Home page
│   ├── announcements.html          # Announcements board & publishing form
│   ├── resources.html              # Resource library & download modal
│   ├── about.html                  # About & FAQ page
│   ├── contact.html                # Contact & support inquiry page
│   ├── error.html                  # Custom 404 page for S3 website hosting
│   ├── config.js                   # API Gateway base URL configuration
│   ├── styles.css                  # Responsive stylesheet
│   ├── portal.js                   # Interactive portal logic & API client
│   └── version.json                # Machine-readable release version and build ID
├── backend/
│   └── index.js                    # AWS Lambda handler for API Gateway + DynamoDB
├── deliverables/                   # Packaged exam submission artifacts & live evidence
├── docs/
│   ├── architecture.mmd            # Mermaid cloud architecture diagram
│   └── Technical_Report.md         # Comprehensive technical report
├── terraform/
│   ├── versions.tf                 # Terraform & AWS/Random/Archive providers + default tags
│   ├── variables.tf                # Input variables and validation rules
│   ├── main.tf                     # S3 bucket, versioning, public access block, website config, policy
│   ├── backend.tf                  # DynamoDB tables, Lambda function, API Gateway HTTP API
│   ├── oidc.tf                     # GitHub OIDC provider and least-privilege IAM deploy role
│   ├── outputs.tf                  # Bucket, website URL, API endpoint, and IAM Role ARN outputs
│   └── terraform.tfvars.example    # Example variable values
├── tests/
│   ├── portal.test.js              # Frontend & HTML structure tests (node --test)
│   └── backend.test.js             # Backend Lambda + mocked DynamoDB tests (node --test)
├── .gitignore                      # Excludes Terraform state files, tfvars, and build zips
└── README.md                       # Project documentation and reproduction guide
```

---

## Prerequisites

- **Git** (`>= 2.40`)
- **Node.js** (`>= 20`, tested on `v24.21.0`)
- **Terraform CLI** (`>= 1.6.0`, tested on `v1.17.2`)
- **AWS CLI v2** (`>= 2.32.0`, authenticated via `aws login`)
- **GitHub Account & Repository**

---

## Local Development & Testing

Run the full automated frontend and backend test suite locally from the repository root:

```bash
node --test tests/portal.test.js tests/backend.test.js
```

---

## Infrastructure Provisioning (Terraform)

1. Navigate to `terraform/` and copy `terraform.tfvars.example` to `terraform.tfvars`:
   ```bash
   cd terraform
   cp terraform.tfvars.example terraform.tfvars
   ```
2. Run the standard Terraform workflow:
   ```bash
   terraform fmt -check -recursive
   terraform init
   terraform validate
   terraform plan -out=tfplan
   terraform apply tfplan
   ```
3. Note the outputs (`bucket_name`, `website_url`, `api_endpoint`, `lambda_function_name`, `github_actions_role_arn`).

> **State Security Note:** `*.tfstate`, `*.tfstate.*`, `.terraform/`, `*.tfvars`, and `backend.zip` are excluded via `.gitignore` and must never be committed to a public repository.

---

## CI/CD & OIDC Configuration (GitHub Actions)

1. In GitHub **Settings → Secrets and variables → Actions → Variables**, add:
   - `AWS_ROLE_ARN`: `arn:aws:iam::131227886268:role/horizon-portal-prod-gha-deploy`
   - `S3_BUCKET_NAME`: `horizon-portal-prod-993e8b30`
   - `AWS_REGION`: `eu-north-1`
   - `WEBSITE_URL`: `http://horizon-portal-prod-993e8b30.s3-website.eu-north-1.amazonaws.com`
2. Push or merge to `main` (or trigger `Deploy Portal to AWS S3` manually via `workflow_dispatch`).
3. GitHub Actions runs all frontend/backend tests and Terraform validation, authenticates to AWS via OIDC without static access keys, syncs `app/` to S3, and verifies the live endpoint.

---

## Verification & Controlled Failure Testing

1. **Automated Update Verification:** Update `version` and `build` in `app/version.json` and `app/index.html`, push to `main`, and verify the updated build ID at `<website_url>/version.json`.
2. **Controlled Failure Test:** Create a feature branch, introduce a failing assertion in `tests/portal.test.js` or invalid HCL in `terraform/main.tf`, push, and observe GitHub Actions halting the pipeline before deployment. Revert the fault and confirm CI passes.

---

## Academic Integrity & Acknowledgements

- Developed individually for UTAMU **CNW 2203 — Cloud Computing Project Examination**.
- Built using official documentation for AWS S3, AWS Lambda, Amazon API Gateway, Amazon DynamoDB, AWS IAM OIDC, Terraform AWS Provider, GitHub Actions, and Node.js `node:test`.
- AI-assisted coding and documentation tools were used for scaffolding, test generation, and technical report drafting, with all code reviewed, tested, and verified by the student.
