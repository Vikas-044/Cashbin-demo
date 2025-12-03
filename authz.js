const { newEnforcer } = require("casbin");
const mongoose = require("mongoose");
const MongooseAdapter = require("casbin-mongoose-adapter").default;

let enforcer;

async function initCasbin() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(process.env.MONGODB_URL, {
    tls: true,
    tlsAllowInvalidCertificates: false,
  });

  console.log("Creating Casbin adapter...");
  const adapter = await MongooseAdapter.newAdapter(process.env.MONGODB_URL, {
    tls: true,
  });

  console.log("Initializing Casbin enforcer...");
  enforcer = await newEnforcer("model.conf", adapter);
  await enforcer.loadPolicy();

  const existing = await enforcer.getPolicy();
  console.log("Existing policies in DB:", existing);

  if (existing.length === 0) {
    console.log("MongoDB EMPTY → importing CSV policies...");

    const fileEnforcer = await newEnforcer("model.conf", "policy.csv");

    // Load P rules
    const pPolicies = await fileEnforcer.getPolicy();
    console.log("P-policies:", pPolicies);

    for (const rule of pPolicies) {
      await enforcer.addPolicy(...rule);
    }

    // Load G rules
    const gPolicies = await fileEnforcer.getGroupingPolicy();
    console.log("G-policies:", gPolicies);

    for (const rule of gPolicies) {
      await enforcer.addGroupingPolicy(...rule);
    }

    await enforcer.savePolicy();
    console.log("CSV policies imported into MongoDB");
  }

  console.log("Casbin initialized");
}

function authorize(dom, obj, act) {
  return async (req, res, next) => {
    const sub = req.user || "guest";

    console.log("ENFORCE:", sub, dom, obj, act);

    const allowed = await enforcer.enforce(sub, dom, obj, act);

    if (!allowed) return res.status(403).json({ error: "Forbidden" });

    next();
  };
}

module.exports = { initCasbin, authorize };
