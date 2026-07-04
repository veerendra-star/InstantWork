const dns = require('dns').promises;

async function testDNS() {
  console.log("Testing DNS resolution for MongoDB cluster...");
  try {
    const srv = await dns.resolveSrv('_mongodb._tcp.cluster0.sxm041b.mongodb.net');
    console.log("SRV Records resolved successfully:", srv);
  } catch (err) {
    console.error("DNS SRV resolution failed:", err);
  }

  try {
    const txt = await dns.resolveTxt('cluster0.sxm041b.mongodb.net');
    console.log("TXT Records resolved successfully:", txt);
  } catch (err) {
    console.error("DNS TXT resolution failed:", err);
  }
}

testDNS();
