const fs = require('fs');
const path = require('path');
const os = require('os');

/**
 * Automatically detects the local IPv4 address and updates:
 * 1. backend/.env (LOCAL_IP=...)
 * 2. mobile/lib/api_config.dart (static const String baseUrl = ...)
 */

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  // Define priority: Wi-Fi is usually best for mobile development
  const priorityTerms = ['wi-fi', 'wlan', 'wireless', 'ethernet', 'lan'];
  
  // Collect all valid IPv4
  for (const name of Object.keys(interfaces)) {
    const lowerName = name.toLowerCase();
    
    // Ignore known virtual/internal names
    if (lowerName.includes('virtual') || lowerName.includes('vbox') || lowerName.includes('vmware') || 
        lowerName.includes('docker') || lowerName.includes('tailscale') || lowerName.includes('loopback')) {
      continue;
    }

    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        // De-prioritize common host-only/sharing ranges
        const isVirtualRange = iface.address.startsWith('192.168.56.') || iface.address.startsWith('192.168.137.');
        
        candidates.push({
          address: iface.address,
          name: lowerName,
          priority: priorityTerms.findIndex(term => lowerName.includes(term)),
          isVirtualRange
        });
      }
    }
  }

  // Sort: 
  // 1. Specific priority (Wi-Fi > Ethernet > ...)
  // 2. Non-virtual range > Virtual range
  candidates.sort((a, b) => {
    // If one is virtual range and other isn't, prefer non-virtual
    if (a.isVirtualRange !== b.isVirtualRange) {
      return a.isVirtualRange ? 1 : -1;
    }
    // Compare by priority term (lower index is better)
    const pA = a.priority === -1 ? 999 : a.priority;
    const pB = b.priority === -1 ? 999 : b.priority;
    return pA - pB;
  });

  if (candidates.length > 0) {
    return candidates[0].address;
  }
  
  return '127.0.0.1';
}

async function syncIp() {
  const ip = getLocalIp();
  console.log(`\nDetected Local IP: ${ip}`);

  const backendDir = path.resolve(__dirname, '..');
  const mobileDir = path.resolve(backendDir, '..', 'mobile');

  // 1. Update backend/.env
  const envPath = path.join(backendDir, '.env');
  if (fs.existsSync(envPath)) {
    let envContent = fs.readFileSync(envPath, 'utf8');
    if (envContent.includes('LOCAL_IP=')) {
      envContent = envContent.replace(/LOCAL_IP=.*/, `LOCAL_IP=${ip}`);
    } else {
      envContent += `\nLOCAL_IP=${ip}`;
    }
    fs.writeFileSync(envPath, envContent);
    console.log(`Updated backend/.env -> LOCAL_IP=${ip}`);
  } else {
    console.error(`Could not find .env at ${envPath}`);
  }

  // 2. Update mobile/lib/api_config.dart
  const apiConfigPath = path.join(mobileDir, 'lib', 'api_config.dart');
  if (fs.existsSync(apiConfigPath)) {
    let dartContent = fs.readFileSync(apiConfigPath, 'utf8');
    // Regex to match the baseUrl line for mobile: : "http://...:5000";
    const baseUrlRegex = /: "http:\/\/.*:5000"; \/\/ Updated to current local IP/g;
    const newLine = `: "http://${ip}:5000"; // Updated to current local IP`;
    
    if (baseUrlRegex.test(dartContent)) {
      dartContent = dartContent.replace(baseUrlRegex, newLine);
      fs.writeFileSync(apiConfigPath, dartContent);
      console.log(`Updated mobile/lib/api_config.dart -> ${ip}`);
    } else {
      // Try a more generic match if the comment is missing
      const genericRegex = /: "http:\/\/.*:5000";/g;
      if (genericRegex.test(dartContent)) {
        dartContent = dartContent.replace(genericRegex, newLine);
        fs.writeFileSync(apiConfigPath, dartContent);
        console.log(`Updated mobile/lib/api_config.dart (generic match) -> ${ip}`);
      } else {
        console.error(`Could not find expected baseUrl pattern in ${apiConfigPath}`);
      }
    }
  } else {
    console.error(`Could not find api_config.dart at ${apiConfigPath}`);
  }
}

syncIp().catch(err => console.error(`Error syncing IP:`, err));
