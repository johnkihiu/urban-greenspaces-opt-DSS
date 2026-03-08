document.addEventListener("DOMContentLoaded", () => {

let sites = JSON.parse(localStorage.getItem("sites")) || [];
let selectedLatLng = null;

/* MAP */
const map = L.map('map').setView([-0.783, 37.04], 11);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

map.on('click', function(e) {
    selectedLatLng = e.latlng;
    L.marker(e.latlng).addTo(map)
        .bindPopup("Selected Location")
        .openPopup();
});

/* Utilities */
function saveSites() {
    localStorage.setItem("sites", JSON.stringify(sites));
}

function showMessage(id, msg, type="warning") {
    document.getElementById(id).innerHTML =
        `<span class="${type}">${msg}</span>`;
}

/* Add Site */
window.addSite = function () {

    let name = document.getElementById("name").value.trim();
    let env = parseFloat(document.getElementById("env").value);
    let social = parseFloat(document.getElementById("social").value);
    let cost = parseFloat(document.getElementById("cost").value);

    if (!name || isNaN(env) || isNaN(social) || isNaN(cost)) {
        showMessage("inputWarning","Fill all fields correctly.");
        return;
    }

    if (!selectedLatLng) {
        showMessage("inputWarning","Select location on map.");
        return;
    }

    sites.push({ name, env, social, cost,
        lat:selectedLatLng.lat,
        lng:selectedLatLng.lng
    });

    saveSites();
    displaySites();
    clearInputs();
};

function clearInputs(){
    ["name","env","social","cost"].forEach(id=>{
        document.getElementById(id).value="";
    });
    selectedLatLng=null;
}

/* Display */
function displaySites(){
    if(sites.length===0){
        document.getElementById("siteList").innerHTML="No sites yet.";
        return;
    }

    let html=`<table>
    <tr><th>Name</th><th>Env</th><th>Social</th><th>Cost</th><th>Action</th></tr>`;

    sites.forEach((s,i)=>{
        html+=`
        <tr>
            <td>${s.name}</td>
            <td>${s.env}</td>
            <td>${s.social}</td>
            <td>${s.cost}</td>
            <td>
                <button onclick="deleteSite(${i})">Delete</button>
            </td>
        </tr>`;
    });

    html+="</table>";
    document.getElementById("siteList").innerHTML=html;
}

window.deleteSite=function(i){
    sites.splice(i,1);
    saveSites();
    displaySites();
};

window.clearAll=function(){
    sites=[];
    saveSites();
    displaySites();
    document.getElementById("results").innerHTML="";
};

/* Weights */
window.updateWeights=function(){
    let w_env=parseFloat(w_env_input.value);
};

window.updateWeights=function(){
    let w_env=parseFloat(document.getElementById("w_env").value);
    let w_social=parseFloat(document.getElementById("w_social").value);
    let w_cost=parseFloat(document.getElementById("w_cost").value);

    document.getElementById("envVal").innerText=w_env.toFixed(2);
    document.getElementById("socialVal").innerText=w_social.toFixed(2);
    document.getElementById("costVal").innerText=w_cost.toFixed(2);

    let total=w_env+w_social+w_cost;
    let btn=document.getElementById("calculateBtn");

    if(Math.abs(total-1)>0.01){
        showMessage("weightWarning","Weights must sum to 1.");
        btn.disabled=true;
        btn.classList.add("disabled-btn");
    }else{
        showMessage("weightWarning","Weights valid ✓","success");
        btn.disabled=false;
        btn.classList.remove("disabled-btn");
    }
};

/* Calculate */
window.calculate=function(){

    let w_env=parseFloat(document.getElementById("w_env").value);
    let w_social=parseFloat(document.getElementById("w_social").value);
    let w_cost=parseFloat(document.getElementById("w_cost").value);
    let budget=parseFloat(document.getElementById("budget").value);

    if(isNaN(budget)||budget<=0){
        showMessage("budgetWarning","Enter valid budget.");
        return;
    }

    let envValues=sites.map(s=>s.env);
    let socialValues=sites.map(s=>s.social);
    let costValues=sites.map(s=>s.cost);

    let minEnv=Math.min(...envValues),maxEnv=Math.max(...envValues);
    let minSocial=Math.min(...socialValues),maxSocial=Math.max(...socialValues);
    let minCost=Math.min(...costValues),maxCost=Math.max(...costValues);

    sites.forEach(s=>{
        let normEnv=(s.env-minEnv)/(maxEnv-minEnv||1);
        let normSocial=(s.social-minSocial)/(maxSocial-minSocial||1);
        let normCost=(s.cost-minCost)/(maxCost-minCost||1);
        normCost=1-normCost;

        s.score=(normEnv*w_env)+(normSocial*w_social)+(normCost*w_cost);
    });

    sites.sort((a,b)=>b.score-a.score);

    let selected=[];
    let remaining=budget;

    sites.forEach(s=>{
        if(s.cost<=remaining){
            selected.push(s);
            remaining-=s.cost;
        }
    });

    renderResults(selected,remaining);
};

function renderResults(selected,remaining){
    let html=`<table>
    <tr><th>Name</th><th>Score</th><th>Cost</th><th>Status</th></tr>`;

    sites.forEach(s=>{
        let pct=(s.score*100).toFixed(0);
        let isSel=selected.includes(s);

        html+=`
        <tr class="${isSel?'selected-row':''}">
            <td>${s.name}</td>
            <td>
                ${s.score.toFixed(3)}
                <div class="progress-bar">
                    <div style="width:${pct}%">${pct}%</div>
                </div>
            </td>
            <td>${s.cost}</td>
            <td>${isSel?'Selected':'Not Selected'}</td>
        </tr>`;
    });

    html+=`</table><br>
    <strong>Remaining Budget:</strong> ${remaining}`;

    document.getElementById("results").innerHTML=html;
}

displaySites();

});