# PharmaCare MERN

Use Node 24 in store. Run npm ci and npm run local. Open http://127.0.0.1:4310 and choose First owner setup under Sign in. Use the private key in .local-db/owner-key.txt once. Register other accounts separately and assign staff roles from the owner account.

Local MongoDB persists under .local-db and is for testing on a trusted computer only. Never upload this folder. Use sample information only. Run npm test and npm run test:mongo for isolated checks.

Deploy store separately from Vue. Configure MONGODB_URI with a dedicated named replica-set database and BOOTSTRAP_KEY with a long random secret in the server environment. Redeploy after changing settings. Without MongoDB the public catalog is read-only. Remove the bootstrap setting and redeploy after owner enrollment.

The server seeds example products. Validate inventory, prices, taxes, permissions and backup recovery before rollout. Payments, delivery and refunds are internal records without provider settlement. Prescription sales are blocked. Support messages are for sample inquiries only. Review remaining Vue parity and Bengali translations before accepting customers.
