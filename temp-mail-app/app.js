const API_BASE = "https://api.mail.tm";

let token = "";
let currentEmail = "";
let currentPassword = "";
let currentOtp = "";
let refreshTimer = null;

const emailInput = document.getElementById("emailAddress");
const generateBtn = document.getElementById("generateBtn");
const refreshBtn = document.getElementById("refreshBtn");

const copyEmailBtn = document.getElementById("copyEmailBtn");
const copyOtpBtn = document.getElementById("copyOtpBtn");

const mailList = document.getElementById("mailList");
const mailContent = document.getElementById("mailContent");

const domainLabel = document.getElementById("domainLabel");
const mailCount = document.getElementById("mailCount");
const messageCounter = document.getElementById("messageCounter");
const statEmails = document.getElementById("statEmails");

const otpCode = document.getElementById("otpCode");

const statusText = document.getElementById("statusText");

function setStatus(text){
if(statusText){
statusText.textContent = text;
}
}

function randomString(length){
const chars =
"abcdefghijklmnopqrstuvwxyz0123456789";

let result = "";

for(let i = 0; i < length; i++){
    result += chars[
        Math.floor(Math.random() * chars.length)
    ];
}

return result;

}

async function getDomain(){

const response =
    await fetch(
        API_BASE + "/domains"
    );

const data =
    await response.json();

if(
    !data["hydra:member"] ||
    !data["hydra:member"].length
){
    throw new Error(
        "도메인 조회 실패"
    );
}

return data["hydra:member"][0].domain;

}

async function createMailbox(){

try{

    setStatus("생성중");

    const domain =
        await getDomain();

    domainLabel.textContent =
        domain;

    currentEmail =
        randomString(10)
        + "@"
        + domain;

    currentPassword =
        randomString(12);

    const createResponse =
        await fetch(
            API_BASE + "/accounts",
            {
                method:"POST",
                headers:{
                    "Content-Type":
                    "application/json"
                },
                body:JSON.stringify({
                    address:
                        currentEmail,
                    password:
                        currentPassword
                })
            }
        );

    if(!createResponse.ok){
        throw new Error(
            "계정 생성 실패"
        );
    }

    const tokenResponse =
        await fetch(
            API_BASE + "/token",
            {
                method:"POST",
                headers:{
                    "Content-Type":
                    "application/json"
                },
                body:JSON.stringify({
                    address:
                        currentEmail,
                    password:
                        currentPassword
                })
            }
        );

    const tokenData =
        await tokenResponse.json();

    token =
        tokenData.token;

    emailInput.value =
        currentEmail;

    setStatus("활성");

    await loadMessages();

    startAutoRefresh();

}catch(error){

    console.error(error);

    setStatus("오류");
}

}

async function loadMessages(){

if(!token){
    return;
}

try{

    const response =
        await fetch(
            API_BASE + "/messages",
            {
                headers:{
                    Authorization:
                    "Bearer " + token
                }
            }
        );

    const data =
        await response.json();

    const mails =
        data["hydra:member"] || [];

    renderMessages(mails);

    mailCount.textContent =
        mails.length;

    messageCounter.textContent =
        mails.length;

    statEmails.textContent =
        mails.length;

}catch(error){

    console.error(error);
}

}

function renderMessages(mails){

if(!mails.length){

    mailList.innerHTML =
        "<div class='empty-state'><p>메일이 없습니다</p></div>";

    return;
}

mailList.innerHTML = "";

mails.forEach(mail => {

    const item =
        document.createElement("div");

    item.className =
        "mail-item";

    item.innerHTML =
        "<div class='mail-subject'>"
        +
        (mail.subject || "(제목 없음)")
        +
        "</div>"
        +
        "<div class='mail-from'>"
        +
        (mail.from
            ? mail.from.address
            : "")
        +
        "</div>";

    item.addEventListener(
        "click",
        () => {
            openMail(mail.id);
        }
    );

    mailList.appendChild(item);

});

}

async function openMail(id){

try{

    const response =
        await fetch(
            API_BASE + "/messages/" + id,
            {
                headers:{
                    Authorization:
                    "Bearer " + token
                }
            }
        );

    const mail =
        await response.json();

    const body =
        mail.text ||
        mail.intro ||
        (
            mail.html &&
            mail.html.length
            ? mail.html[0]
            : "내용 없음"
        );

    mailContent.innerHTML =
        "<h3>"
        +
        (mail.subject || "")
        +
        "</h3><hr>"
        +
        body;

    detectOTP(body);

}catch(error){

    console.error(error);

    mailContent.textContent =
        "메일 불러오기 실패";
}

}

function detectOTP(content){

const match =
    String(content)
    .match(/\b\d{4,8}\b/);

if(match){

    currentOtp =
        match[0];

    otpCode.textContent =
        currentOtp;

}else{

    currentOtp = "";

    otpCode.textContent =
        "------";
}

}

function startAutoRefresh(){

if(refreshTimer){
    clearInterval(
        refreshTimer
    );
}

refreshTimer =
    setInterval(
        loadMessages,
        10000
    );

}

generateBtn.addEventListener(
"click",
createMailbox
);

if(refreshBtn){
refreshBtn.addEventListener(
"click",
loadMessages
);
}

if(copyEmailBtn){

copyEmailBtn.addEventListener(
    "click",
    async () => {

        if(!currentEmail){
            return;
        }

        await navigator.clipboard
        .writeText(
            currentEmail
        );
    }
);

}

if(copyOtpBtn){

copyOtpBtn.addEventListener(
    "click",
    async () => {

        if(!currentOtp){
            return;
        }

        await navigator.clipboard
        .writeText(
            currentOtp
        );
    }
);

}