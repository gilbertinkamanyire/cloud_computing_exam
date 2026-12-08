# Horizon Organisation Portal — Cloud Computing Project (CNW 2203)

An automated, Infrastructure-as-Code (IaC) cloud web portal built for **CNW 2203: Cloud Computing Project Examination** (UTAMU). The solution hosts a responsive organisation portal on **Amazon S3**, provisions all AWS resources with **Terraform**, and automates testing and deployment using **GitHub Actions** with keyless **OpenID Connect (OIDC)** authentication.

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

The **Horizon Organisation Portal** enables a small organisation to publish official information, announcements, and downloadable resources to its members and stakeholders. It includes:
- **Homepage & Purpose Summary**: Clear overview of the organisation's mission, portal metrics, and a live **version/build identifier** (`v1.0.0`, `2026.12.08-001` in both the UI and `/version.json`).
- **Organisation Announcements**: Interactive category filtering (`All`, `General`, `Events`, `Policy`) and real-time keyword search.
- **Member Resources & Guides**: Filterable document library (`Guides`, `Forms`, `Reports`) with a detail preview modal.
- **About & FAQ + Inquiry Form**: Organisation contact details, expandable FAQ accordion, and a client-side validated feedback form.

---

## Architecture & Technologies

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript | Responsive, dependency-free static web application |
| **Testing** | Node.js Built-in Test Runner (`node:test`) | Automated unit and HTML/metadata validation tests |
| **Cloud Hosting** | Amazon S3 Static Website Hosting | Low-cost, high-durability static web hosting |
| **IaC** | Terraform (`>= 1.6`, AWS Provider `~> 5.0`) | Declarative provisioning of S3, public access policy, and OIDC IAM |
| **CI/CD** | GitHub Actions (`ci.yml`, `deploy.yml`) | Automated verification on PR/push and deployment on merge to `main` |
| **Security** | AWS IAM + GitHub OIDC (`sts:AssumeRoleWithWebIdentity`) | Short-lived credentials without permanent AWS access keys |

See [docs/architecture.mmd](docs/architecture.mmd) and [docs/Technical_Report.md](docs/Technical_Report.md) for the full architecture diagram and design justification.

---

## Repository Structure

```text
.
├── .github/
│   └── workflows/
│       ├── ci.yml              # Continuous Integration (tests + Terraform checks)
│       └── deploy.yml          # Continuous Deployment to AWS S3 via OIDC
├── app/
│   ├── index.html              # Main portal page
│   ├── error.html              # Custom 404 page for S3 website hosting
│   ├── styles.css              # Responsive stylesheet
│   ├── portal.js               # Interactive portal logic & exported testable helpers
│   └── version.json            # Machine-readable release version and build ID
├── docs/
│   ├── architecture.mmd        # Mermaid cloud architecture diagram
│   └── Technical_Report.md     # Comprehensive 8–12 page technical report
├── terraform/
│   ├── versions.tf             # Terraform & AWS provider configuration + default tags
│   ├── variables.tf            # Input variables and validation rules
│   ├── main.tf                 # S3 bucket, versioning, public access block, website config, policy
│   ├── oidc.tf                 # GitHub OIDC provider and least-privilege IAM deploy role
│   ├── outputs.tf              # Bucket name, website URL, and IAM Role ARN outputs
│   └── terraform.tfvars.example# Example variable values
├── tests/
│   └── portal.test.js          # Automated test suite (node --test)
├── .gitignore                  # Excludes Terraform state files and local artifacts
└── README.md                   # Project documentation and reproduction guide
```

---

## Prerequisites

- **Git** (`>= 2.40`)
- **Node.js** (`>= 20`, tested on `v24.21.0`)
- **Terraform CLI** (`>= 1.6.0`)
- **AWS CLI v2** (`>= 2.x`) authenticated to an AWS account (`aws login` or SSO)
- **GitHub Account & Repository**

---

## Local Development & Testing

Run the automated test suite locally from the repository root:

```bash
node --test tests/portal.test.js
```

To preview the portal locally, serve the `app/` directory with any static server (for example, `npx serve app` or opening `app/index.html` in a browser).

---

## Infrastructure Provisioning (Terraform)

1. Navigate to the `terraform/` directory and create your local `terraform.tfvars` file:
   ```bash
   cd terraform
   cp terraform.tfvars.example terraform.tfvars
   ```
2. Edit `terraform.tfvars` and set `github_repository` to your `<github-username>/<repo-name>`.
3. Run the standard Terraform workflow:
   ```bash
   terraform fmt -check -recursive
   terraform init
   terraform validate
   terraform plan -out=tfplan
   terraform apply tfplan
   ```
4. Note the outputs printed at the end of `terraform apply`:
   - `bucket_name`
   - `website_url`
   - `github_actions_role_arn`

> **State Security Note:** `*.tfstate`, `*.tfstate.*`, `.terraform/`, and `*.tfvars` are excluded via `.gitignore` and must never be committed to a public repository.

---

## CI/CD & OIDC Configuration (GitHub Actions)

1. In your GitHub repository, go to **Settings → Secrets and variables → Actions → Variables** and add:
   - `AWS_ROLE_ARN`: value of `github_actions_role_arn` from Terraform outputs
   - `S3_BUCKET_NAME`: value of `bucket_name` from Terraform outputs
   - `AWS_REGION`: e.g. `eu-north-1`
   - `WEBSITE_URL`: value of `website_url` from Terraform outputs
2. Push or merge a commit to `main` (or run `Deploy Portal to AWS S3` manually via **Actions → workflow_dispatch**).
3. GitHub Actions will:
   - Run `node --test tests/portal.test.js`
   - Run `terraform fmt -check`, `terraform init -backend=false`, and `terraform validate`
   - Request a short-lived OIDC token and assume the IAM role without static AWS keys
   - Sync `app/` to S3 and verify the live HTTP endpoint and `version.json`

---

## Verification & Controlled Failure Testing

1. **Automated Update Verification**: Update `version` and `build` in `app/version.json` and `app/index.html`, push to `main`, and verify the updated build ID at `<website_url>/version.json` and in the webpage footer.
2. **Controlled Failure Test**: Create a feature branch, introduce an intentional failing assertion in `tests/portal.test.js` or invalid HCL in `terraform/main.tf`, open a Pull Request, and observe GitHub Actions blocking the workflow with a failed status check. Revert the fault and confirm CI passes.

---

## Academic Integrity & Acknowledgements

- Developed individually for UTAMU **CNW 2203 — Cloud Computing Project Examination**.
- Built using official documentation for AWS S3, AWS IAM OIDC, Terraform AWS Provider, GitHub Actions (`actions/checkout`, `actions/setup-node`, `hashicorp/setup-terraform`, `aws-actions/configure-aws-credentials`), and Node.js `node:test`.
- AI-assisted coding and documentation tools were used for scaffolding, test generation, and technical report drafting, with all code reviewed, tested, and verified by the student.
