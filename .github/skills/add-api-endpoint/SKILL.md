---
name: add-api-endpoint
description: Add a Dairy Shop API endpoint. Use when implementing a new backend route.
---

# Add an API endpoint

1. Find a similar existing endpoint and follow its patterns.
2. Identify the required request and response Zod contracts.
3. Implement the handler, service, and repository changes as needed.
4. Apply the appropriate authentication and authorization checks.
5. Register the endpoint with the local API if required.
6. Add focused tests and run relevant checks.
7. Summarize the changes and verification results.

# Verification

1. Confirm that the new endpoint is correctly registered and accessible.
2. Validate that the request and response contracts are correctly enforced.
3. Ensure that authentication and authorization checks are functioning as expected.
4. Run the added tests and verify that they pass.
5. Check for any unintended side effects on existing endpoints.
6. Verify that the endpoint behaves correctly under edge cases and error conditions.
7. Confirm that any changes are compatible with existing frontend and backend integrations.
8. Document the new endpoint and any relevant usage instructions for future reference.

<!--
How to use it in chat:
/add-api-endpoint Add an endpoint to retrieve a product by SKU.
 -->
