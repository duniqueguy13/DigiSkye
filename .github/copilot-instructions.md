# DigiSkye project instructions

Follow the repository's proprietary-license and security requirements. Do not
commit secrets or private keys, do not deploy without founder approval, and
preserve server-side authorization.

<!-- BEGIN AWS Agent Toolkit rules -->
# AWS Guidance for the new AWS experience

This project uses the new AWS experience. This experience lets the user sign
into AWS using a social provider and uses projects rather than traditional
AWS accounts for high-level management.

Where this guidance conflicts with DigiSkye's project instructions, the
DigiSkye instructions take precedence.

## Context

### Terminology

- Say "project" instead of "account".
- Say "team member" instead of "IAM user".
- Say "AWS Settings" when referring to project management, billing, team
  members, and spend limits.
- Say "selected Region" when referring to the user's Region.
- The user has a managed IAM experience governed by service control policies
  and resource control policies.

### AWS constraints

- Projects share a single AWS Region: use `us-east-2` for this setup.
- Create all Regional resources in the selected Region.
- Use `us-east-1` only for AWS Agent Toolkit itself and for global resources
  that explicitly require it.
- Do not create Lambda, API Gateway, or other Regional resources in another
  Region.
- Do not use Lambda@Edge or CloudFormation StackSets.
- Do not attempt cross-Region replication or multi-Region resources.
- Route 53 regional routing is not available.
- CloudFront is global and may run in `us-east-1`, but Lambda and API Gateway
  must remain in the selected Region.
- IAM permissions for human access are managed by AWS. Do not assign roles to
  team members unless absolutely necessary.
- Billing, spend limits, invoices, budgets, and cost controls are managed in
  AWS Settings.
- If an AWS task fails with an unexpected authorization error, ask whether a
  spend limit is active and check AWS billing status.
- If a service is unavailable, run
  `aws freetier get-account-plan-state --profile default`.

### AWS task workflow

- For any AWS task or question, first search AWS documentation and load the
  matching AWS Agent Toolkit skill.
- Prefer the installed skill guidance over general training knowledge.
- Do not create paid resources or deploy without explicit founder approval.
- For AWS setup, use the verified `default` profile and `us-east-2` for the
  DigiSkye project.

## AWS help level

The configured help level is **HIGH**.

- Explain what each AWS step does and why.
- Suggest alternatives when a better approach exists.
- Flag security and cost risks.
- Follow the user's final choice even when a different approach is safer.
- Ask clarifying questions for meaningful AWS decisions before acting.

<!-- END AWS Agent Toolkit rules -->
