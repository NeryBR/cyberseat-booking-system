const {test}=require("node:test")
const assert=require("node:assert/strict")
const origin="http://127.0.0.1:"+(process.env.TEST_PORT||3092),endpoint=origin+"/api/gaming"
const id=crypto.randomUUID()
function post(action,provider="steam",value="",cookie=""){
 return fetch(endpoint,{method:"POST",headers:{"content-type":"application/json",origin,cookie},body:JSON.stringify({action,provider,value,id})})
}
test("Steam uses a separate callback per attempt and cancellation adds no account",async()=>{
 const states=[]
 for(let i=0;i<2;i++){
 const res=await post("connect")
 const url=new URL((await res.json()).url)
 assert.equal(url.origin,"https://steamcommunity.com")
 const back=new URL(url.searchParams.get("openid.return_to"))
 assert.equal(back.origin,origin)
 states.push(back.searchParams.get("state"))
 back.searchParams.set("openid.mode","cancel")
 const cancel=await fetch(back,{headers:{cookie:res.headers.get("set-cookie").split(";")[0]},redirect:"manual"})
 assert.equal(cancel.status,303)
 assert.equal(cancel.headers.get("location"),origin+"/profile?gaming=failed")
 }
 assert.notEqual(...states)
})
test("Dota 2, FACEIT and Lichess reject invalid input locally",async()=>{
 for(const p of ["dota","faceit","lichess"])assert.equal((await post("add",p,"///")).status,400)
})
test("Tracker profile URLs open the player, not the overview segment",async()=>{
 for(const [provider,path] of Object.entries({valorant:"tracker.gg/valorant/profile/riot/Player%23KZ",apex:"apex.tracker.gg/apex/profile/origin/Player",pubg:"op.gg/pubg/user/Player",fortnite:"fortnitetracker.com/profile/all/Player"})){
 const body=await (await post("add",provider,"https://"+path+"/overview")).json()
 assert.equal(body.accounts[provider].id,"https://"+path)
 assert.equal(body.accounts[provider].via,"public")
 }
})
test("Tracker nicknames produce public player URLs on their default platforms",async()=>{
 for(const [provider,name,path] of [
  ["valorant","Игрок KZ#007","tracker.gg/valorant/profile/riot/%D0%98%D0%B3%D1%80%D0%BE%D0%BA%20KZ%23007"],
  ["pubg","Player_KZ","op.gg/pubg/user/Player_KZ"],
  ["fortnite","Player One","fortnitetracker.com/profile/all/Player%20One"],
  ["apex","Player-42","apex.tracker.gg/apex/profile/origin/Player-42"],
 ]){
  const res=await post("add",provider,name)
  assert.equal(res.status,200,provider)
  const account=(await res.json()).accounts[provider]
  assert.equal(account.id,"https://"+path)
  assert.equal(account.name,name)
  assert.equal(account.via,"public")
 }
 for(const [provider,value] of [["valorant","NoTag"],["valorant","Player#"],["pubg","../user"],["fortnite","bad/name"],["apex","https://example.com/player"]]){
  assert.equal((await post("add",provider,value)).status,400,provider)
 }
})
