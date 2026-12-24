# 003. A contract and a sample API

- **Status**: accepted
- **Context**: An app needs an API, but the starter shouldn't choose one for you, and nobody should have to install a backend to see it run. Mocking inside the app hides real problems, such as a phone that can't reach your computer.
- **Decision**: Describe the API in `docs/api-contract.md`, and include a small real one in `scripts/sample-api.ts`, with no packages. `pnpm dev` runs it, and tests call the same code.
- **Consequences**:
  - The app runs right after installing, and any API that follows the contract can replace the sample.
  - Tests cover real requests and errors, not made-up answers.
  - The sample API listens on your network while `pnpm dev` runs. It only holds sample data, and it's never part of the app.
  - The contract and the sample API have to change together.
