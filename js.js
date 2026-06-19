var
  from,
  lastFrom,
  netId,
  web3,
  ethProvider,
  ethSigner,
  rialContract,
  mainContract,
  inputData,
  accounts;

let structs = {}
let privKeys = {}

const entities = {}
const voteWeights = {}

const chainId = 1337; // toHex?

const ganacheScan = "http://localhost:8000/";

window.onload = async (e) => await initiateDOM();

async function initiateDOM() {
  web3 = new Web3(new Web3.providers.HttpProvider("http://127.0.0.1:8545/"));

  ethProvider = new ethers.providers.JsonRpcProvider("http://127.0.0.1:8545/");
  
  await getEntities();
  await getContracts();
  await getKeys();

  await getActivityIDs();

  initNav();

  switchAccount(0);

  console.log({initRial: await sendContract("initRial", [rialContract._address], 0)});

  console.log({rialContract: await callContract("rialContract")});

  // createProgress();

  // await reportProgress();

  
  window.addEventListener(
    "keydown",
    event => {
      if (event.key == "q" && event.code == "KeyQ") window.scrollTo(0, 0);
    },
    true,
  );
}

function initNav() {
  const nomodal = document.getElementsByClassName("nomodal");
  const nomodalFuncs = [
    () => console.log(from), //loginMetamask,
    () => createProgress("Report"),
    () => createProgress("Validate"),
    // () => createProgress("Consensus"),
    // getCurrentProgress,
    () => createActivity(),
    createProject,
    // async e => await finalizeActivity(),
    // async e => await finalizeProject(),
    storeData,
    retrieveData,
    // runTest,
    // redeploy
  ];

  for (let i = 0; i < nomodal.length; i++) {
    nomodal[i].addEventListener('click', nomodalFuncs[i]);
  }

  const navModalBtn = document.getElementsByClassName("navModalBtn");
  const navModalBtnFuncs = [
    () => {
      changeEntities([
        ["Computer Vision-Powered Device", () => switchAccount(0)],
        ["Contractor's Site Engineer", () => switchAccount(1)],
        ["Contractor's Technical Expert", () => switchAccount(2)],
        ["Contractor's Site Manager", () => switchAccount(3)],
        ["Contractor's PMO Expert", () => switchAccount(4)],
        ["Contractor's Project Manager", () => switchAccount(5)],
        ["Subcontractor's Representative", () => switchAccount(8)],
        ["Contractor's Technical Office Manager", () => switchAccount(9)],
        ["Contractor's PMO Director", () => switchAccount(10)],
        ["Contractor's Machinery Expert", () => switchAccount(11)],
        ["Contractor's Procurement Officer", () => switchAccount(12)],
      ], "purple")
    },
    () => {
      changeEntities([
        ["Engineer's Representative", () => switchAccount(6)],
        ["Employer's Representative", () => switchAccount(7)],
      ], "orange")
    },
    
  ];

  for (let i = 0; i < navModalBtn.length; i++) {
    navModalBtn[i].addEventListener('click', navModalBtnFuncs[i]);
  }

  const consensus = document.getElementsByClassName("consensus");
  const consensusFuncs = [
    // () => createConsensus(true, false),
    async () => createConsensus(true, true),
    
    () => createConsensus(false, false),
  ];

  for (let i = 0; i < consensus.length; i++) {
    consensus[i].addEventListener('click', consensusFuncs[i]);
  } 
}

function changeEntities(arr, bgColor) {
  document.getElementById("entities").remove();
  const navModal = zCreateElement("nav", "navModal", "entities");

  let modal = zCreateElement("div", "modal");

  for (const i of arr) {
    let navModalBtn = zCreateElement("nav", "navModalBtn");
    
    navModalBtn.innerHTML = i[0];
    navModalBtn.addEventListener("click", i[1]);

    // if (bgColor === "purple") navModalBtn.classList.add("");
    // else navModalBtn.classList.remove("");
    
    navModalBtn.style = bgColor === "purple" ? "background: rgb(167, 128, 211);" : "background: rgb(213, 165, 74);";
    modal.append(navModalBtn);
  }

  navModal.innerHTML = "Entity";
  navModal.append(modal);

  document.getElementById("category").append(navModal);

  const navBtn = document.getElementsByClassName("navBtn");

  for (const i of navBtn) {
    if (bgColor !== "purple") i.classList.add("redNavBtn");
    else i.classList.remove("redNavBtn");
  }
}

function createConsensus(internal, withSub) {
  
  let accountsInConsensus;
  let councilType;

  if (internal === true) {
    if (withSub === false) {
      accountsInConsensus = voteWeights.internalA;
      councilType = "Internal Council";
      activityInfo[lastActivity].councilType = 0;
    }
    else {
      accountsInConsensus = voteWeights.internalB; 
      councilType = "Internal Council With Subcontractor";
      activityInfo[lastActivity].councilType = 1;
    }
  }
  else {
    accountsInConsensus = voteWeights.external;
    councilType = "External Council";
    activityInfo[lastActivity].councilType = 2;
  }

  var wrapper = zCreateElement("div", "progressWrapper");
  var heading = zCreateElement("h3", "heading");
  
  heading.innerHTML = councilType;

  wrapper.append(heading);
  var btn = zCreateElement("button");

  for (const i of accountsInConsensus) {
    var entity = zCreateElement("input", "Centity");
    var participate = zCreateElement("input", "Cparticipate");
    var progress = zCreateElement("input", "Cprogress");
    var timestamp = zCreateElement("input", "Ctimestamp");

    participate.type = "checkbox";
    progress.type = "number";
    progress.min = 0;
    progress.max = 100;

    progress.value = activityObj[lastActivity][0][developmentObj[lastActivity]][1];

    timestamp.type = "datetime-local";

    participate.checked = true;

    switchAccount(i);
    entity.title = i;
    entity.value = entities[from].entity;
    
    console.log({lastActivity});

    var labels = ["Entity", "Participate", "Progress", "Timestamp"];
    var inputs = [entity, participate, progress, timestamp];
    
    for (let i = 0; i < inputs.length; i++) {    
      var div = zCreateElement("div");
      var label = zCreateElement("label");
      label.innerHTML = labels[i];
      div.append(label, inputs[i]);
      wrapper.append(div);
    }
  }
  
  btn.addEventListener('click', getConsensus, false);

  btn.innerHTML = "Consensus Results";
  wrapper.append(btn);

  document.getElementById("wrapper").append(wrapper);

  wrapper.scrollIntoView();
}

async function getConsensus(e) {
  if (!from) return createMessage("Entity has not been set yet, please switch account");
  const wrapper = e.currentTarget.parentElement;
  const heading = wrapper.children[0].innerHTML;

  const consensusObj = {}

  const Centity = document.getElementsByClassName("Centity"); 
  const Cparticipate = document.getElementsByClassName("Cparticipate"); 
  const Cprogress = document.getElementsByClassName("Cprogress"); 
  const Ctimestamp = document.getElementsByClassName("Ctimestamp"); 

  for (let i = 0; i < Centity.length; i++) {
    if (Cparticipate[i].checked === true) consensusObj[Centity[i].title] = {
      progress: Number(Cprogress[i].value),
      timestamp: convertToTimestamp(Ctimestamp[i].value) || Date.now()
    };
    else consensusObj[Centity[i].title] = false;
  }
  
  const internal = heading.includes("Internal Council");
  const withSub = heading.includes("With Subcontractor");

  console.log({consensusObj, internal, withSub});

  await initConsensus(internal, withSub, consensusObj);
  wrapper.remove();

  if (internal == true) await getCurrentProgress(
    lastActivity, 
    activityInfo[lastActivity].activityValue,
    activityInfo[lastActivity].paidValue,
    activityInfo[lastActivity].councilType,
    Date.now()
  );

  else {
    createMessage(`Finalize Activity has been triggered, since external council is complete`);

    await finalizeActivity(
      lastActivity, 
      activityInfo[lastActivity].activityValue,
      activityInfo[lastActivity].paidValue,
      activityInfo[lastActivity].councilType,
      Date.now()
    );
  }
} 

async function initConsensus(internal, withSub, consensusObj) {
  if (consensusObj) {
    let nonParticipants = {
      heading: "Entities that did not participate in consensus"
    };

    for (const i of Object.keys(consensusObj)) {
      switchAccount(i);
      if (consensusObj[i] !== false) await reportProgress(lastActivity, consensusObj[i].progress, consensusObj[i].timestamp, false, true);
      else nonParticipants[entities[from].entity] = from; 
    }

    if (Object.keys(nonParticipants).length > 1) createDiv(nonParticipants);
    
    return;
  }

  let accountsInConsensus;

  if (internal === true) {
    if (withSub === false) accountsInConsensus = voteWeights.internalA;
    else accountsInConsensus = voteWeights.internalB; 
  }
  else accountsInConsensus = voteWeights.external;

  console.log({accountsInConsensus});

  let nonParticipants = {
    heading: "Entities that did not participate in consensus"
  };

  for (const i of accountsInConsensus) {
    switchAccount(i);
    const report = prompt(`Include ${entities[from].entity} in consensus?`, "true");
    if (report === "true" || report === true) await reportProgress(lastActivity, null, null, false, true);
    else nonParticipants[entities[from].entity] = from; 
  }

  if (Object.keys(nonParticipants).length > 1) createDiv(nonParticipants);
}

function zCreateElement(elem, classes, id) {
  var a = document.createElement(elem);

  if (Array.isArray(classes)) {
    for (let i = 0; i < classes.length; i++) {
      a.classList.add(classes[i]);
    }
  } else if (classes) a.classList.add(classes);

  if (id) a.id = id;
  return a;
}

function interactWithContract(
  read,
  funcName,
  params,
  value
) {
  return new Promise(async (resolve, reject) => {

    console.log({read, funcName, params, value});
    const funcToRun = mainContract.methods[funcName].apply(null, params);
    
    funcToRun.estimateGas({from})
    .then(async (gas) => {

      if (read === true) {
        resolve(await funcToRun.call({ from }));
      } 
      else {
        resolve(await createTransaction(
          mainContract._address,
          gas,
          funcToRun.encodeABI(),
          value
        ));
      }
    })
    .catch(err => reject({err}));
  });
}

async function callContract(funcName, params) {
  if (!params) params = [];
  return await interactWithContract(true, funcName, params, 0);
}

async function sendContract(funcName, params, value) {
  if (!params) params = [];
  if (!value) value = 0;
  return await interactWithContract(false, funcName, params, value);
}

function createTransaction(to, gas, data, value) {
  return new Promise((resolve, reject) => {
    web3.eth.sendTransaction({
      from,
      to,
      gas,
      value,
      data
    })
    .on('transactionHash', (hash) => console.log({hash}))
    .on('receipt', (receipt) => resolve({receipt}))
    .on('confirmation', (confirmationNumber, receipt) => {})
    .on('error', (err) => reject({err}))
  })
}

function getNum(bigIntNum) {
  return Number(BigInt(bigIntNum));
}

function addressZero() {
  return "0x0000000000000000000000000000000000000000";
}

async function loginMetamask(_chainId) {
  var acc;

  if (ethereum) {
    web3 = new Web3(ethereum);
    try {
      acc = await ethereum.request({
        method: "eth_requestAccounts",
      });
    } catch (error) {
      console.error(error);
    }

    const id = parseInt(await ethereum.request({ method: "eth_chainId" }), 16);
    console.log(`Network Id: ${id}`);

    if (id !== chainId) {
      try {
        await ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [
            {
              chainId: web3.utils.toHex(chainId),
            },
          ],
        });
      } catch (err) {
        if (err.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainName: 'Localhost 8545',
                chainId: web3.utils.toHex(chainId),
                nativeCurrency: { 
                  name: 'Local Ethereum', 
                  decimals: 18, 
                  symbol: 'ETH' 
                },
                rpcUrls: ['http://localhost:8545']
              }
            ]
          });
        }
      }
    }
  } else createMessage("Metamask has not been detected!");

  if (acc) {
    from = acc[0];
    console.log(`Account: ${from}`);

    await web3.eth.getChainId().then((id) => (netId = id));
    await getContracts();
  }
}

// ethereum.on("chainChanged", async (chainId) => {
//   await loginMetamask();
// });

// ethereum.on("accountsChanged", async (accounts) => {
//   await loginMetamask();
// });

const networks = {
  1: "images/Ether.png",
  1337: "images/Ether.png",
};

async function getEntities() {
  const req = await fetch(`/entities`);
  const {entityNames, args} = await req.json();

  console.log({entityNames, args});

  Object.assign(entities, entityNames);
  Object.assign(voteWeights, {internalA: [], internalB: [], external: []});

  for (const i of Object.keys(entities)) {
    const {internalA, internalB, external} = entities[i];

    if (internalA > 0) voteWeights.internalA.push(entities[i].id);
    if (internalB > 0) voteWeights.internalB.push(entities[i].id);
    if (external > 0) voteWeights.external.push(entities[i].id);
  }
}

async function getActivityIDs() {
  const req = await fetch(`/activityIDs`);
  const res =  await req.json();

  console.log({req, res});

  for (const i of res) {
    const [IDs, Activity_Value, Paid_Value, Activity_Name] = i;
    activityInfo[IDs] = {
      activityValue: Activity_Value, 
      paidValue: Paid_Value, 
      activityName: Activity_Name
    }
  }

  return res;
}

async function getContracts() {
  const request = await fetch(`/contract`);
  
  const { projectManagement, rial } = await request.json();

  mainContract = new web3.eth.Contract(projectManagement.abi, projectManagement.address);
  rialContract = new web3.eth.Contract(rial.abi, rial.address);
  console.log({mainContract, rialContract});
}

async function getKeys() {
  const request = await fetch(`./keys.json`);
  
  const { private_keys } = await request.json();

  console.log({private_keys});

  for (const add of Object.keys(private_keys)) {
    privKeys[add] = private_keys[add];
  }
}

async function getAccounts() {
  return await web3.eth.getAccounts()
  // const provider = new ethers.providers.Web3Provider(window.ethereum);
  // const accounts = await provider.listAccounts();
}

function getAccountFromPrivKey(privkey) {
  return web3.eth.accounts.privateKeyToAccount(privkey)
}

function switchAccount(index) {
  const addresses = Object.keys(privKeys);
  const privKey = privKeys[addresses[index]];
  
  const acc = getAccountFromPrivKey(privKey);
  ethSigner = new ethers.Wallet(privKey, ethProvider);

  lastFrom = from;
  from = acc.address;

  let entity;
  if (entities[from]) entity = entities[from].entity;

  console.log({entity, from, index, privKey, ethSigner});

  const nomodal = document.getElementsByClassName("nomodal");

  nomodal[0].innerHTML = entity;
  nomodal[0].style = index < 6 ? "background: rgb(140, 100, 190);" : "background: rgb(200, 150, 55);";

  if (index === 0) {
    nomodal[1].style = "opacity: 1;cursor: pointer;";
    nomodal[2].style = "opacity: 0.6;cursor: not-allowed;";
  }
  else {
    nomodal[1].style = "opacity: 0.6;cursor: not-allowed;";
    nomodal[2].style = "opacity: 1;cursor: pointer;";
  }

  // console.log({ethSigner, from, index, privKey, entity});
}

const EIP712Domain = [
  { name: "name", type: "string" },
  { name: "version", type: "string" },
  { name: "chainId", type: "uint256" },
  { name: "verifyingContract", type: "address" },
]

const Progress = [
  { name: "activityID", type: "string" },
  { name: "progress", type: "uint256" },
  { name: "timestamp", type: "uint256" },
]

function getTypedData(msgObj) {
  const name = "Project Management";
  const version = "1";

  return {
    types: {
      // EIP712Domain,
      Progress,
    },
    primaryType: "Progress",
    domain: {
      name,
      version,
      chainId,
      verifyingContract: mainContract._address,
    },
    message: msgObj,
  };
}

function signTypedData(msgObj, metaMask) {
  return new Promise(async (resolve, reject) => {
    const typedData = getTypedData(msgObj);
    console.log({typedData});

    if (metaMask === true) {
      await loginMetamask();
      web3.currentProvider.sendAsync({
        method: "eth_signTypedData_v4",
        params: [from, JSON.stringify(typedData)],
        from,
      },
      (err, res) => {
        if (res) {
          console.log(res);
          resolve({
            sig: res.result,
            typedData,
          });
        } else {
          console.error(err);
          reject(err);
        }
      });
    } else {
      const { domain, types, message } = typedData;
      resolve({
        sig: await ethSigner._signTypedData(
          domain, 
          types, 
          message
        ),
        typedData
      });
    }
  })
}

async function getLocalVar() {
  return {
    name: await callContract("name"),
    version: await callContract("version"),
  }
}

async function verifyTypedData(typedData, sig) {
  const { domain, types, message } = typedData;

  let signer = await callContract("getProgressSigner", [
    Object.values(message),
    sig
  ]);

  console.log({signer, from, isSignerValid: signer === from});
  
  return ethers.utils.verifyTypedData(domain, types, message, sig);
}

function checkSigner(signer, address) {
  // console.log({signer, address});
  return signer.toString().toLowerCase() === address.toString().toLowerCase();
}

let lastActivity = "";
let activityInfo = {};

async function createProgress(headingTxt) {
  var wrapper = zCreateElement("div", "progressWrapper");
  var heading = zCreateElement("h3", "heading");
  var activityID = zCreateElement("select", "activityID");
  var progress = zCreateElement("input", "progress");
  var timestamp = zCreateElement("input", "timestamp");

  var subcontractor = zCreateElement("input", "subcontractor");

  var btn = zCreateElement("button");

  heading.innerHTML = headingTxt || "Report";

  wrapper.append(heading);

  var opt = zCreateElement("option");
  opt.innerHTML = "Choose";
  opt.selected = true; 
  opt.disabled = true; 
  opt.hidden = true;
  activityID.append(opt);

  for (const i of Object.keys(activityInfo)) {
    var opt = zCreateElement("option");
    opt.value = i;
    opt.innerHTML = i;
    activityID.append(opt);
  }

  progress.type = "number";
  progress.min = 0;
  progress.max = 100;
  // timestamp.type = "date";
  timestamp.type = "datetime-local";
  subcontractor.type = "checkbox";

  progress.placeholder = "0-100";

  console.log({lastActivity});

  let hasSub = true;//

  if (lastActivity) {
    activityID.value = lastActivity;
    activityID.style = "color: #fff";  
  }

  if (
    lastActivity && 
    activityObj[lastActivity][0][developmentObj[lastActivity]][1]
  ) {
    progress.value = activityObj[lastActivity][0][developmentObj[lastActivity]][1];
  }

  var labels = ["Activity ID", "Progress", "Timestamp", "Subcontractor"];
  var inputs = [activityID, progress, timestamp, subcontractor];
  
  if (hasSub === true) {
    labels.pop();
    inputs.pop();
  }
  
  for (let i = 0; i < inputs.length; i++) {    
    var div = zCreateElement("div");
    var label = zCreateElement("label");
    label.innerHTML = labels[i];
    div.append(label, inputs[i]);
    wrapper.append(div);
  }
  
  btn.addEventListener('click', getProgress, false);

  btn.innerHTML = "Sign";
  wrapper.append(btn);

  document.getElementById("wrapper").append(wrapper);

  wrapper.scrollIntoView();

  activityID.addEventListener('change', e => e.currentTarget.style = "color: #fff", false);
}

function createActivity() {
  var wrapper = zCreateElement("div", "progressWrapper");
  var heading = zCreateElement("h3", "heading");
  var activityID = zCreateElement("input", "activityID");
  var activityValue = zCreateElement("input", "activityValue");
  var paidValue = zCreateElement("input", "paidValue");
  var councilType = zCreateElement("input", "councilType");
  var timestamp = zCreateElement("input", "timestamp");

  var btn = zCreateElement("button");

  heading.innerHTML = "Finalize Activity";

  wrapper.append(heading);

  timestamp.type = "datetime-local";

  activityID.value = lastActivity;
  activityValue.value = activityInfo[lastActivity].activityValue;
  paidValue.value = activityInfo[lastActivity].paidValue;
  councilType.value = activityInfo[lastActivity].councilType;

  console.log({lastActivity});

  var labels = ["Activity ID", "Activity Value", "Paid Value", "Council Type", "Timestamp"];
  var inputs = [activityID, activityValue, paidValue, councilType, timestamp];
  
  for (let i = 0; i < inputs.length; i++) {    
    var div = zCreateElement("div");
    var label = zCreateElement("label");
    label.innerHTML = labels[i];
    div.append(label, inputs[i]);
    wrapper.append(div);
  }
  
  btn.addEventListener('click', getActivity, false);

  btn.innerHTML = "Finalize Activity";
  wrapper.append(btn);

  document.getElementById("wrapper").append(wrapper);

  wrapper.scrollIntoView();
}

function createProject() {
  var wrapper = zCreateElement("div", "progressWrapper");
  var heading = zCreateElement("h3", "heading");
  var activityID = zCreateElement("input", "activityID");
  var timestamp = zCreateElement("input", "timestamp");

  var btn = zCreateElement("button");

  heading.innerHTML = "Finalize Project";

  wrapper.append(heading);

  timestamp.type = "datetime-local";

  activityID.value = Object.keys(activityObj).join(",");

  console.log({lastActivity});

  var labels = ["Activities", "Timestamp"];
  var inputs = [activityID, timestamp];
  
  for (let i = 0; i < inputs.length; i++) {    
    var div = zCreateElement("div");
    var label = zCreateElement("label");
    label.innerHTML = labels[i];
    div.append(label, inputs[i]);
    wrapper.append(div);
  }
  
  btn.addEventListener('click', getProject, false);

  btn.innerHTML = "Finalize Project";
  wrapper.append(btn);

  document.getElementById("wrapper").append(wrapper);

  wrapper.scrollIntoView();
}

// let subcontractor = false;

async function getProgress(e) {
  if (!from) return createMessage("Entity has not been set yet, please switch account");
  const wrapper = e.currentTarget.parentElement;

  const heading = wrapper.children[0].innerHTML;
  const activityID = wrapper.children[1].children[1].value;
  const progress = Number(wrapper.children[2].children[1].value);
  const timestamp = convertToTimestamp(wrapper.children[3].children[1].value) || null;

  await reportProgress(
    activityID,
    progress,
    timestamp,
    heading === "Validate"
  );

  wrapper.remove();
}

async function getActivity(e) {
  if (!from) return createMessage("Entity has not been set yet, please switch account");
  const wrapper = e.currentTarget.parentElement;

  const heading = wrapper.children[0].innerHTML;
  const activityID = wrapper.children[1].children[1].value;
  const activityValue = Number(wrapper.children[2].children[1].value);
  const paidValue = Number(wrapper.children[3].children[1].value);
  const councilType = Number(wrapper.children[4].children[1].value);
  const timestamp = convertToTimestamp(wrapper.children[5].children[1].value) || Date.now();

  await finalizeActivity(
    activityID,
    activityValue,
    paidValue,
    councilType,
    timestamp
  );

  wrapper.remove();
}

async function getProject(e) {
  if (!from) return createMessage("Entity has not been set yet, please switch account");
  const wrapper = e.currentTarget.parentElement;

  const heading = wrapper.children[0].innerHTML;
  const activityIDs = wrapper.children[1].children[1].value;
  const timestamp = convertToTimestamp(wrapper.children[2].children[1].value) || Date.now();

  await finalizeProject(
    activityIDs.split(","),
    timestamp
  );

  wrapper.remove();
}

function progressMsg(
  activityID, 
  progress, 
  timestamp
) {
  return {
    activityID: activityID || prompt("activityID", lastActivity),
    progress: Number(progress || prompt("progress", 95)),
    timestamp: timestamp || Date.now(),
  }
}

var agreedObj = {}
var developmentObj = {}
var activityObj = {}

async function reportProgress(
  activityID, 
  progress,
  timestamp,
  validator,
  consensus,
  notPrint
) {
  if (!ethSigner) return createMessage("Entity has not been set yet, please switch account");
  const msg = progressMsg(activityID, progress, timestamp);
  console.log({msg});

  const {sig, typedData} = await signTypedData(msg, false);
  const isSignerValid = checkSigner(await verifyTypedData(typedData, sig), from);

  const objUsed = {
    msg,
    sig,
    typedData,
    isSignerValid,
    entity: entities[from].entity,
  }

  if (!activityObj[activityID]) activityObj[activityID] = [[],[],[]];
  if (!developmentObj[activityID]) developmentObj[activityID] = 0;
  
  activityObj[activityID][0].push(Object.values(msg));
  activityObj[activityID][1].push(from);
  activityObj[activityID][2].push(sig);

  if (validator === true) developmentObj[activityID]++;

  console.log({objUsed, activityObj, developmentObj, agreedObj, activityInfo});

  if (!activityID) activityID = msg.activityID;

  msg["signature"] = sig;
  msg.activityName = activityInfo[activityID].activityName;
  if (notPrint !== true) createDiv(msg, true);
  lastActivity = activityID;

  const isRep = from.toLowerCase() === "0x5500fa90d27b7edce06e958bd3190b9584f21d3b" ||
  from.toLowerCase() === "0x3c4f2638d7c12e86249bf32ce0417542533f4eba";

  if (
    isRep &&
    consensus !== true &&
    notPrint !== true
  ) {
    if (activityInfo[lastActivity].councilType >= 0) {
      const lastP = activityObj[lastActivity][0].pop();
      const lastA = activityObj[lastActivity][1].pop();
      const lastS = activityObj[lastActivity][2].pop();
  
      if (lastP[1] !== agreedObj[lastActivity]) {
        
        delete activityObj[lastActivity];
  
        await reportProgress(lastActivity, agreedObj[lastActivity], Date.now(), false, false, true);
  
        activityObj[lastActivity][0].push(lastP);
        activityObj[lastActivity][1].push(lastA);
        activityObj[lastActivity][2].push(lastS);
        
        developmentObj[lastActivity] = 1;
  
        createMessage(`Activity ${lastActivity} (${activityInfo[lastActivity].activityName}) has moved to External Council, since ${entities[from].entity} has disagreed with agreed progress.`);
        
        return createConsensus(false, false);
      }

      if (from.toLowerCase() === "0x5500fa90d27b7edce06e958bd3190b9584f21d3b") {
        createMessage(`Finalize Activity has been triggered, since ${entities[from].entity} has agreed with the progress.`);
    
        console.log(activityInfo[lastActivity]);
    
        return await finalizeActivity(lastActivity, activityInfo[lastActivity].activityValue, activityInfo[lastActivity].paidValue, activityInfo[lastActivity].councilType, Date.now());
      }
      return;
    }
    else {
      const lastP = activityObj[lastActivity][0].length - 1;
      if (
        activityObj[lastActivity][0][lastP][1] !== 
        activityObj[lastActivity][0][0][1]
      ) {
        createMessage(`Activity ${lastActivity} (${activityInfo[lastActivity].activityName}) has moved to External Council, since ${entities[from].entity} has disagreed with agreed progress.`);
        
        return createConsensus(false, false);
      }

      if (from.toLowerCase() === "0x5500fa90d27b7edce06e958bd3190b9584f21d3b") {
        createMessage(`Finalize Activity has been triggered, since ${entities[from].entity} has agreed with the progress.`);
    
        console.log(activityInfo[lastActivity]);
    
        return await finalizeActivity(lastActivity, activityInfo[lastActivity].activityValue, activityInfo[lastActivity].paidValue, 0, Date.now());
      }
      return;
    }
  }

  if (activityObj[activityID] && activityObj[activityID][0].length >= 2) {
    if (
      activityObj[activityID][0][0][1] !== progress &&
      consensus !== true &&
      notPrint !== true
    ) {
      createMessage(`Activity ${lastActivity} (${activityInfo[lastActivity].activityName}) has been moved to consensus, since validated progress does not match reported progress`);
      // createConsensus(true, false);
      createConsensus(true, true);
    }
  }
}

async function getCurrentProgress(activity, activityValue, paidValue, councilType, timestamp) {
  
  if (!activity && activity !== 0) {
    activity = prompt("Activity ID?", lastActivity);
    activityValue = Number(prompt("Activity Value in Rial?", 10_000_000));
    paidValue = Number(prompt("Paid Value in Rial?", 1_000_000));
    councilType = Number(prompt("Council Type", 0));
    timestamp = Date.now();
  }

  const params = [...activityObj[activity], activityValue, councilType, timestamp, developmentObj[activity]];

  const res = await callContract("finalizeActivity", [params, paidValue, false]);

  delete res.earnedValue;
  agreedObj[lastActivity] = getNum(res.finalProgress);

  createDiv({heading: "Consensus Results", activityName: activityInfo[lastActivity].activityName, ...res});
}

async function finalizeActivity(activity, activityValue, paidValue, councilType, timestamp) {

  if (!activity && activity !== 0) {
    activity = prompt("Activity ID?", lastActivity);
    activityValue = Number(prompt("Activity Value in Rial?", 10_000_000));
    paidValue = Number(prompt("Paid Value in Rial?", 1_000_000));
    councilType = Number(prompt("Council Type", 0));
    timestamp = Date.now();
  }

  const params = [...activityObj[activity], activityValue, councilType, timestamp, developmentObj[activity]];
  const {receipt} = await sendContract("finalizeActivity", [params, paidValue, true]);

  // activityObj[activity] = [[],[],[]];
  // developmentObj[activity] = false;

  if (receipt) {
    let event = await getActivityFinalized();
    await printEvent({activityName: activityInfo[lastActivity].activityName, ...event}, receipt, "Activity Finalized");
  }
}

async function finalizeProject(activities, timestamp) {

  if (!activities && !Array.isArray(activities)) {
    activities = prompt("Activity IDs? (separated with comma and no space)", Object.keys(activityObj).join(",")).split(",");
    timestamp = Date.now();
  }
  
  const {receipt} = await sendContract("finalizeProject", [activities, timestamp]);

  if (receipt) {
    const event = await getProjectFinalized();
    await printEvent(event, receipt, "Project Finalized");
  }
}

async function printEvent(event, receipt, heading) {
  const {
    from,
    to,
    gasUsed,
    effectiveGasPrice,
    blockNumber,
    blockHash,
    transactionHash,
  } = receipt;

  createDiv({
    heading,
    ...event[0].returnValues,
    totalRialsMinted: await rialContract.methods.totalSupply(rialContract._address).call(),
    // totalSupplyOfRial: await rialContract.methods.totalSupply().call()
    from,
    to,
    gasUsed,
    effectiveGasPrice,
    blockNumber,
    blockHash,
    transactionHash,
  });
}

function storeData() {
  window.localStorage.setItem("activityObj", JSON.stringify({activityObj, lastActivity, developmentObj, agreedObj, activityInfo}));
  createMessage("Stored");
  console.log({activityObj, lastActivity, developmentObj, agreedObj, activityInfo});
}

function retrieveData() {
  ({activityObj, lastActivity, developmentObj, agreedObj, activityInfo} = JSON.parse(window.localStorage.getItem("activityObj")));
  createMessage("Retrieved");
  console.log({activityObj, lastActivity, developmentObj, agreedObj, activityInfo});
}

function getActivityFinalized() {
  return new Promise((resolve, reject) => {
     mainContract.getPastEvents('activityFinalized', {
      fromBlock: 1,
      toBlock: 'latest'
    }, (error, event) => { 
      console.log({error, event});
    })
    .then((events) => {
      console.log({events});

      resolve(events.slice(-1));
    })
  })
}

function getProjectFinalized() {
  return new Promise((resolve, reject) => {
     mainContract.getPastEvents('projectFinalized', {
      fromBlock: 1,
      toBlock: 'latest'
    }, (error, event) => { 
      console.log({error, event});
    })
    .then((events) => {
      console.log({events});

      resolve(events.slice(-1));
    })
  })
}

function createDiv(e, printFrom) {
  var wrapper = zCreateElement("div", "wrapper");

  if (printFrom === true) e.entity = entities[from].entity;

  const nums = [
    "activityValue",
    "earnedValue",
    "paymentValue",
    "paidValue",
    "projectValue",
    "totalEarnedValue",
    "totalPaid",
    "totalPayments",
    "totalRialsMinted",
    // "totalSupplyOfRial",
  ]

  for (const i of Object.keys(e)) {
    if (isNaN(i) && i !== "__length__") {
      var div = zCreateElement("div");
      var h3 = zCreateElement("h3");
      var h4 = zCreateElement("h4");
      
      h3.innerHTML = i;

      if (nums.includes(i)) h4.innerHTML = Number(e[i]).toLocaleString();
      else if (i === "activities") h4.innerHTML = e[i].join(", ");
      else h4.innerHTML = i !== "timestamp" ? e[i] : convertToDate(getNum(e[i]));

      div.append(h3, h4);
      wrapper.append(div);
    }
  }
  document.getElementById("wrapper").append(wrapper);
  wrapper.scrollIntoView();
}

function createMessage(msg) {
  var wrapper = zCreateElement("div", "wrapper");
  var div = zCreateElement("div");
  var h3 = zCreateElement("h3");

  h3.innerHTML = msg;
  div.append(h3);
  wrapper.append(div);
  document.getElementById("wrapper").append(wrapper);
}

function convertToTimestamp(date) {
  return new Date(date).getTime();
}

function convertToDate(timestamp) {
  return new Date(timestamp).toLocaleString('en-US')
}

async function redeploy() {
  
  const req = await fetch(`/redeploy`);
  const res =  await req.json();

  console.log({req, res});

  if (res.success === true) {
    window.location.reload();
  }
}

async function runTest() {
  console.log(await getLocalVar());
  switchAccount(0);
  
  // Date format: YYYY-MM-DD T HH:MM:SS
  // Council Types: 
  //    0) Internal
  //    1) Internal With Subcontractor
  //    2) External

  // ReportProgress(Activity ID, Progress, Date, Is Validator);
 
  await reportProgress("1.1.2", 95, convertToTimestamp("2001-10-26T07:30:00"), false);
  
  // Validate

  switchAccount(1);
  await reportProgress(lastActivity, 95, convertToTimestamp("2001-10-26T12:15:00"), true);
  
  switchAccount(2);
  await reportProgress(lastActivity, 95, convertToTimestamp("2001-10-27"), true);
  
  switchAccount(3);
  await reportProgress(lastActivity, 90, convertToTimestamp("2001-10-27"), true);

  // InitConsensus(Internal, With Subcontractor, Object);

  await initConsensus(true, false, {
    1: {progress: 80, timestamp: convertToTimestamp("2001-10-30")}, // 12%
    2: {progress: 95, timestamp: convertToTimestamp("2001-10-30")}, // 10%
    3: {progress: 92, timestamp: convertToTimestamp("2001-10-30")}, // 13%
    4: false, // not participate 
    5: {progress: 85, timestamp: convertToTimestamp("2001-10-30")}, // 14%
    9: {progress: 60, timestamp: convertToTimestamp("2001-10-30")}, // 12%
    10: {progress: 90, timestamp: convertToTimestamp("2001-10-30")}, // 12%
    11: {progress: 90, timestamp: convertToTimestamp("2001-10-30")}, // 9%
    12: {progress: 88, timestamp: convertToTimestamp("2001-10-30")}, // 8%
  });

  // GetCurrentProgress(Activity ID, Activity Value, Paid Value, Council Type, Date)

  await getCurrentProgress(lastActivity, 10_000_000, 1_000_000, 0, convertToTimestamp("2001-11-01T10:50:10"));

  // FinalizeActivity(Activity ID, Activity Value, Paid Value, Council Type, Date);

  await finalizeActivity(lastActivity, 10_000_000, 1_000_000, 0, convertToTimestamp("2001-11-01T10:50:10"));

  // New Activity with External Council

  switchAccount(0);

  await reportProgress("2.1", 100, convertToTimestamp("2002-10-26T07:30:00"), false);
  
  switchAccount(1);
  await reportProgress(lastActivity, 100, convertToTimestamp("2002-10-26T12:15:00"), true);
  
  switchAccount(2);
  await reportProgress(lastActivity, 85, convertToTimestamp("2002-10-27"), true);
  
  await initConsensus(false, false, {
    5: {progress: 90, timestamp: convertToTimestamp("2002-10-31")}, // 36%
    6: {progress: 80, timestamp: convertToTimestamp("2002-10-31")}, // 33%
    7: {progress: 92, timestamp: convertToTimestamp("2002-10-31")}, // 31%
  });

  // Finalize Activity with External Council so councilType: 2

  await getCurrentProgress(lastActivity, 20_000_000, 2_000_000, 2, convertToTimestamp("2002-11-01T10:50:10"));

  await finalizeActivity(lastActivity, 20_000_000, 2_000_000, 2, convertToTimestamp("2002-11-01T10:50:10"));

  // Finalize Project

  // FinalizeProject(Activities, Date);

  await finalizeProject(["1.1.2", "2.1"], convertToTimestamp("2002-12-30"));
}
