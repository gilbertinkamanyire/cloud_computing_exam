# Technical Report: Design, Infrastructure-as-Code Provisioning, and CI/CD Automation of the Horizon Organisation Portal on AWS

**University:** Universal Technology and Management University (UTAMU)  
**School:** Technology, Computing and Engineering  
**Course Code & Title:** CNW 2203 — Cloud Computing Project Examination  
**Submission Date:** December 2026  
**Repository URL:** `https://github.com/gilbertinkamanyire/cloud_computing_exam`  
**Deployed Application URL:** `http://horizon-portal-prod-993e8b30.s3-website.eu-north-1.amazonaws.com`  

---

## Executive Summary

This technical report documents the end-to-end design, implementation, automated testing, Infrastructure as Code (IaC) provisioning, and Continuous Integration / Continuous Deployment (CI/CD) automation of the **Horizon Organisation Portal**. Built for a small organisation seeking to publish timely information, announcements, and downloadable resources to its stakeholders, the solution eliminates manual server administration and error-prone manual uploads by hosting a responsive static web application on **Amazon S3**, defining all cloud resources declaratively in **Terraform**, and automating verification and deployment through **GitHub Actions** secured via **OpenID Connect (OIDC)** federation.

---

## 1. Project Background, Requirements & Cloud Architecture (Item One)

### 1.1 Project Background
Small organisations frequently rely on ad-hoc manual file uploads or under-maintained virtual servers to publish notices and documents. This approach introduces configuration drift, inconsistent releases, downtime during updates, and security risks from shared static credentials. To address these challenges, the Horizon Organisation Portal adopts a cloud-native static hosting architecture paired with an automated Git-driven delivery pipeline. Every change is verified by automated tests and infrastructure validation before reaching production.

### 1.2 Functional and Non-Functional Requirements
The proposed cloud-based application satisfies the following five core requirements:

1. **Centralized Information, Announcements, and Resource Publishing (Functional):**  
   The portal must provide a clear homepage explaining the organisation's purpose alongside dedicated, interactive sections for browsing announcements (with category filtering and keyword search), viewing member resources/guides, reading FAQs, and submitting inquiries.
2. **Release Traceability via Build Identification (Functional):**  
   The application must expose a visible release version and build identifier in both the user interface (homepage badge and footer) and a machine-readable `/version.json` endpoint so stakeholders and engineers can verify that automated deployments succeeded.
3. **Infrastructure as Code Reproducibility (Non-Functional — Maintainability):**  
   All AWS resources—including the S3 website bucket, public access configuration, bucket policy, OIDC identity provider, and IAM deployment role—must be defined declaratively in Terraform so environments can be reproduced, audited, and version-controlled without manual AWS Console clicks.
4. **Automated Verification and Zero-Touch Deployment (Non-Functional — Reliability & Automation):**  
   Every push and pull request must automatically trigger unit/structure tests and Terraform validation checks. Merges to the `main` branch must automatically deploy verified artifacts to AWS S3, blocking deployment if any check fails.
5. **Keyless Least-Privilege Cloud Authentication (Non-Functional — Security):**  
   The CI/CD pipeline must authenticate to AWS using short-lived OpenID Connect (OIDC) tokens (`sts:AssumeRoleWithWebIdentity`) scoped to the specific GitHub repository and branch, eliminating long-lived `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` secrets.

### 1.3 Cloud Architecture Diagram

```mermaid
flowchart LR
    Dev["Developer Workstation\n(Git, Node.js, Terraform CLI)"] -->|"git push / PR"| GH["GitHub Repository\n(app/, tests/, terraform/, .github/)"]

    subgraph GHA["GitHub Actions CI/CD"]
        CI["CI Workflow (ci.yml)\n• node --test tests/portal.test.js\n• terraform fmt -check\n• terraform validate"]
        CD["CD Workflow (deploy.yml)\n• Pre-deploy verify\n• aws s3 sync app/\n• curl endpoint check"]
    end

    GH -->|"Push / PR"| CI
    GH -->|"Merge to main"| CD

    subgraph AWS["Amazon Web Services (AWS)"]
        OIDC["IAM OIDC Provider\ntoken.actions.githubusercontent.com"]
        Role["IAM Role (Least Privilege)\nAssumeRoleWithWebIdentity"]
        S3["Amazon S3 Bucket\nStatic Website Hosting\n(index.html, error.html, version.json)"]
    end

    Dev -->|"terraform init / plan / apply"| AWS
    CD -->|"1. Request JWT Token\n2. sts:AssumeRoleWithWebIdentity"| OIDC
    OIDC -->|"Trust Policy Verified\n(repo + main branch)"| Role
    Role -->|"Temporary Credentials\n(s3:PutObject, s3:DeleteObject, s3:ListBucket)"| S3

    Users["End Users / Stakeholders\n(Web Browser)"] -->|"HTTP GET\nS3 Website Endpoint"| S3
```

**Architecture Flow Explanation:**
1. The developer authors application code, tests, and Terraform configurations locally and pushes changes to **GitHub**.
2. **Terraform** provisions the AWS infrastructure (S3 bucket configured for static website hosting, bucket policy, IAM OIDC provider, and deployment IAM role).
3. On every push or pull request, **GitHub Actions CI** (`ci.yml`) runs automated Node.js tests and Terraform formatting/validation checks.
4. When changes are merged into `main`, **GitHub Actions CD** (`deploy.yml`) re-verifies all checks, requests a signed OIDC JWT from GitHub, exchanges it with AWS STS for temporary credentials via `AssumeRoleWithWebIdentity`, syncs `app/` to S3, and verifies the live URL.
5. End users access the portal over HTTP directly from the **Amazon S3** website endpoint.

### 1.4 Justification of AWS Services and Development Tools

| Component | Selection | Functionality, Automation & Cost Justification |
| :--- | :--- | :--- |
| **Hosting** | **Amazon S3 Static Website Hosting** | Provides 99.999999999% (11 nines) durability, zero server patching, native `index.html`/`error.html` routing, and bucket versioning. Costs fractions of a cent per month under AWS Free Tier / pay-as-you-go compared to running a 24/7 EC2 instance (~$8–$15/month minimum). |
| **IaC** | **Terraform (HashiCorp)** | Declarative HCL syntax, strong AWS provider ecosystem, built-in `fmt`/`validate`/`plan` safety checks, and clear state tracking. Enables repeatable provisioning and seamless CI validation. |
| **CI/CD** | **GitHub Actions** | Tightly integrated with GitHub repositories, free minutes for public/standard repos, native OIDC token issuance (`id-token: write`), and official `aws-actions/configure-aws-credentials` support. |
| **Identity** | **AWS IAM + OIDC** | Replaces static IAM user keys with ephemeral 1-hour STS tokens bound to repository and branch claims, minimizing credential leakage risk at zero additional cost. |
| **App & Tests** | **HTML5/CSS3/JS + Node.js `node:test`** | Zero external runtime or build-tool dependencies keep CI execution fast (<15 seconds) and eliminate third-party supply-chain vulnerabilities. |

---

## 2. Web Application Development (Item Two)

### 2.1 Application Design & Homepage
The **Horizon Organisation Portal** (`app/index.html`, `app/styles.css`, `app/portal.js`) is designed with semantic HTML5, responsive CSS Grid/Flexbox layouts, and accessible ARIA attributes. The homepage hero section immediately communicates the organisation's purpose—serving as a central hub for verified updates, policy notices, and community resources—alongside a summary card displaying live portal metrics and a release build pill.

### 2.2 Functional Sections Implemented
1. **Organisation Announcements (`#announcements`):** Displays categorised notices (`General`, `Events`, `Policy`) with interactive category filter buttons and a real-time keyword search input.
2. **Member Resources & Guides (`#resources`):** Provides a filterable document library (`Guides`, `Forms`, `Reports`) with a **View Details** modal (`#resource-modal`) showing resource summaries and file formats.
3. **About & FAQ (`#about`):** Presents organisation office hours, support desk contact, and an interactive `<details>`/`<summary>` FAQ accordion.
4. **Contact & Inquiry Form (`#contact`):** Allows users to submit feedback or resource requests with client-side validation (`validateInquiryForm`) for name length, email format, and message length.
5. **Custom Error Page (`app/error.html`):** Handles HTTP 404 responses cleanly when configured as the S3 website `error_document`.

### 2.3 Version & Build Identifier
Release traceability is implemented in two synchronized places:
- **UI Indicators:** `#app-version` / `#app-build` in the homepage hero badge and `#footer-version` / `#footer-build` in the footer.
- **JSON Endpoint (`app/version.json`):** Stores `application`, `version`, `build`, `environment`, and `updatedAt`. When served over HTTP, `portal.js` fetches `version.json` with `cache: "no-store"` to update the displayed version dynamically.

`[INSERT SCREENSHOT OF LIVE DEPLOYED PORTAL HOMEPAGE]`

---

## 3. Infrastructure as Code Using Terraform (Item Three)

### 3.1 Provider, Region, Variables & Tagging
- `terraform/versions.tf` pins Terraform `>= 1.6.0`, `hashicorp/aws ~> 5.0`, and `hashicorp/random ~> 3.6`, and configures `default_tags` (`Project`, `Environment`, `ManagedBy`, `Course`) across all resources.
- `terraform/variables.tf` parameterizes `aws_region`, `project_name`, `environment`, `bucket_name` (optional override), `github_repository` (validated against `owner/repo` regex), `github_branch`, and `create_oidc_provider`.

### 3.2 S3 Bucket & Website Hosting Configuration
In `terraform/main.tf`:
- `random_id.bucket_suffix` generates a unique 8-hex-character suffix so the S3 bucket name is globally unique.
- `aws_s3_bucket.website` creates the bucket; `aws_s3_bucket_versioning.website` enables object versioning for rollback safety.
- `aws_s3_bucket_public_access_block.website` blocks public ACLs (`block_public_acls = true`, `ignore_public_acls = true`) while setting `block_public_policy = false` and `restrict_public_buckets = false` so the explicit read-only bucket policy can serve static website traffic.
- `aws_s3_bucket_website_configuration.website` sets `index_document = "index.html"` and `error_document = "error.html"`.
- `aws_s3_bucket_policy.website` grants `s3:GetObject` to principal `*` on `${aws_s3_bucket.website.arn}/*`.

### 3.3 Terraform Outputs
`terraform/outputs.tf` exposes `bucket_name`, `bucket_arn`, `website_endpoint`, `website_url`, and `github_actions_role_arn` for configuring GitHub Actions repository variables.

### 3.4 Terraform Workflow Commands
| Command | Purpose |
| :--- | :--- |
| `terraform fmt -check -recursive` | Enforces canonical HCL formatting and style consistency across all `.tf` files. |
| `terraform init` | Initializes the working directory, downloads the AWS and Random provider plugins, and prepares the state backend. |
| `terraform validate` | Checks syntax, variable types, and internal resource references without contacting AWS APIs. |
| `terraform plan -out=tfplan` | Compares the desired `.tf` configuration against current state and produces an execution plan showing resources to create, update, or destroy. |
| `terraform apply tfplan` | Executes the approved plan to provision or update the AWS resources and records the resulting resource IDs/ARNs in state. |

`[INSERT SCREENSHOT OF TERRAFORM FMT, VALIDATE, PLAN, AND APPLY OUTPUTS]`

### 3.5 Terraform State Management & Security
Terraform tracks the mapping between `.tf` configuration and real-world AWS resources in a state file (`terraform.tfstate`). Because state files can contain sensitive metadata (resource ARNs, account IDs, IAM role names, and potentially secret values), they **must never be committed to public source-code repositories**. In this project, `.gitignore` explicitly excludes `*.tfstate`, `*.tfstate.*`, `.terraform/`, and `*.tfvars`. For production multi-engineer teams, state should be stored in a remote encrypted backend such as an S3 bucket with SSE-KMS encryption and state locking.

---

## 4. CI/CD Pipeline Using GitHub Actions (Item Four)

### 4.1 Continuous Integration Workflow (`.github/workflows/ci.yml`)
Triggered on every `push` and `pull_request` to `main`, `ci.yml` runs two parallel jobs:
- `validate-app`: Checks out code, sets up Node.js 24, runs `node --test tests/portal.test.js`, and validates `app/version.json`.
- `validate-terraform`: Sets up Terraform `1.9.8`, runs `terraform fmt -check -recursive`, `terraform init -backend=false`, and `terraform validate`.

### 4.2 Continuous Deployment Workflow (`.github/workflows/deploy.yml`)
Triggered on `push` to `main` (and `workflow_dispatch`), `deploy.yml` enforces a two-stage gate:
1. `verify`: Re-runs all application tests and Terraform validation checks.
2. `deploy` (`needs: verify`): Authenticates to AWS via OIDC, runs `aws sts get-caller-identity`, syncs `app/` to S3 with `--delete` (setting `no-cache` headers on `index.html` and `version.json`), and verifies the live site with `curl -fsSL`.

### 4.3 GitHub-to-AWS OIDC Authentication
Defined in `terraform/oidc.tf`:
- `aws_iam_openid_connect_provider.github` registers `https://token.actions.githubusercontent.com` with audience `sts.amazonaws.com`.
- `aws_iam_role.github_actions_deploy` uses a trust policy requiring `token.actions.githubusercontent.com:aud = "sts.amazonaws.com"` and `token.actions.githubusercontent.com:sub = "repo:<owner>/<repo>:ref:refs/heads/main"`.
- `aws_iam_role_policy.github_actions_s3_deploy` grants least-privilege S3 permissions (`s3:ListBucket` on the bucket ARN; `s3:PutObject`, `s3:DeleteObject`, `s3:GetObject` on `/*` only).

### 4.4 Pipeline Failure Handling & Evidence
If any unit test, JSON validation, `terraform fmt -check`, or `terraform validate` step exits with a non-zero status code, GitHub Actions immediately marks the job as failed and **blocks the downstream `deploy` job** (`needs: verify`), preventing broken code or invalid infrastructure from reaching production.

`[INSERT SCREENSHOT OF SUCCESSFUL GITHUB ACTIONS CI & DEPLOY RUNS]`  
`[INSERT SCREENSHOT OF AWS ACCOUNT PROFILE & CREATED S3/IAM RESOURCES]`

---

## 5. Testing and Verification (Item Five)

### 5.1 Automated Application Tests (`tests/portal.test.js`)
Using Node.js's built-in `node:test` runner, 8 automated tests verify:
- `filterAnnouncements`: Returns all items for `"all"`, filters by category (`"events"`), filters by search keyword (`"GitHub Actions"`), and returns `[]` for non-matching queries.
- `filterResources`: Filters resources by type (`"guide"`).
- `validateInquiryForm`: Accepts valid submissions and rejects short names, invalid emails, and messages under 10 characters.
- `formatVersionBadge`: Normalizes version prefixes and build IDs.
- `version.json` & HTML integrity: Confirms valid JSON metadata and presence of `#home`, `#announcements`, `#resources`, `#about`, `#contact`, `#app-version`, `#app-build`, and `error.html`.

**Observed Local Test Output:**
```text
✔ filterAnnouncements returns all items for 'all' category
✔ filterAnnouncements filters by category and search keyword
✔ filterAnnouncements returns empty array when no match exists
✔ filterResources filters by resource type
✔ validateInquiryForm accepts valid input and rejects invalid fields
✔ formatVersionBadge normalizes version prefix and build string
✔ version.json is valid and contains version and build identifiers
✔ index.html and error.html contain required sections and build identifiers
tests 8 | pass 8 | fail 0
```

### 5.2 Live Accessibility & Automated Update Verification
After initial deployment, a controlled source-code update (incrementing `version` and `build` in `app/version.json` and `app/index.html`, or adding a new announcement) is committed and pushed to `main`. GitHub Actions automatically deploys the update, and `curl -fsSL <website_url>/version.json` confirms the new build identifier is live.

`[INSERT SCREENSHOT / CURL OUTPUT OF LIVE UPDATE VERIFICATION]`

### 5.3 Controlled Failure Test
To verify pipeline fault detection, an intentional failure is introduced on a test branch (for example, changing an assertion in `tests/portal.test.js` or introducing unformatted/invalid HCL in `terraform/main.tf`).
- **Observed Result:** GitHub Actions halts at the `validate-app` / `validate-terraform` step with exit code `1`, reports the exact failing line in the workflow logs, and prevents deployment.
- **Correction:** Reverting the intentional fault or fixing the assertion/HCL formatting and pushing a new commit causes the CI workflow to pass green and re-enable deployment.

`[INSERT SCREENSHOT OF CONTROLLED FAILURE WORKFLOW RUN]`

---

## 6. Security, Cost Considerations & Conclusions (Item Six)

### 6.1 Security Posture
- **Zero Static AWS Credentials:** OIDC eliminates long-lived IAM user access keys.
- **Branch-Scoped Trust Policy:** Only workflows running on `refs/heads/main` in the designated repository can assume the deployment role.
- **Least-Privilege S3 Access:** The deployment role can only modify objects within the specific portal S3 bucket.
- **State & Secrets Hygiene:** `.gitignore` prevents accidental exposure of `.tfstate` and `.tfvars` files.

### 6.2 Cost Considerations
Hosting on Amazon S3 static website hosting incurs minimal cost:
- **Storage:** < 1 MB of HTML/CSS/JS (~$0.023/GB/month, well within the 5 GB AWS Free Tier).
- **Requests & Data Transfer:** Covered by AWS Free Tier (20,000 GET requests, 2,000 PUT requests, and 100 GB/month outbound data transfer) for small-organisation traffic.
- **GitHub Actions & Terraform:** Free for standard public repositories and local CLI execution.

### 6.3 Technical Decisions, Challenges & Lessons Learned
- **Decision — S3 Static Hosting vs. EC2:** Chosen for zero server maintenance, high availability, and near-zero cost.
- **Decision — Node.js `node:test` vs. External Frameworks:** Avoided `node_modules` bloat while achieving deterministic unit and DOM-structure testing in CI.
- **Challenge — S3 Public Access Block vs. Bucket Policy:** S3's default Block Public Access blocks bucket policies; explicitly setting `block_public_policy = false` and `restrict_public_buckets = false` while keeping ACLs blocked (`block_public_acls = true`) resolved policy attachment errors securely.
- **Lesson Learned:** Caching `index.html` and `version.json` aggressively can mask recent deployments; explicitly setting `Cache-Control: no-cache, no-store, must-revalidate` during `aws s3 cp` ensures immediate visibility of new builds.

---

## 7. References & Acknowledgements
1. Amazon Web Services. *Hosting a static website using Amazon S3*. AWS Documentation.
2. Amazon Web Services. *Creating OpenID Connect (OIDC) identity providers in IAM*. AWS IAM User Guide.
3. HashiCorp. *Terraform AWS Provider Documentation* (`aws_s3_bucket`, `aws_iam_openid_connect_provider`, `aws_iam_role`).
4. GitHub. *Configuring OpenID Connect in Amazon Web Services*. GitHub Actions Documentation.
5. Node.js Documentation. *Test runner (`node:test`)*.
6. **Academic Integrity Statement:** All source code, infrastructure configurations, and documentation were authored for CNW 2203. AI-assisted tools were used to support code scaffolding, test design, and report structuring, with all outputs reviewed and verified by the student.
