// Generates data artefacts from the single source of truth (src/data.js)
const fs=require('fs');const E=require('../src/engine');const D=require('../src/data');
for(const s of D.scenarios) fs.writeFileSync(__dirname+`/../artefacts/sample_invoices_${s.key}.csv`, E.toCSV(s.state.invoices)+'\n');
const cols=['id','provider','product','type','minAmount','maxAmount','minTenor','maxTenor','rate','rateMax','feePct','advanceRate','repayment','minVintage','minTurnoverL','states','purposes','collateral','requiresUdyam','requiresWomenLed','bankData','buyerTypes','acceptedOnly','minDaysToDue','maxDaysToDue','anchors','needsBuyerOnTReDS','docs','turnaroundDays','termsDate','validUntil','sponsored','paysPlatform','requiredFields','optionalFields'];
const esc=v=>{if(v===undefined||v===null)return '';const s=Array.isArray(v)?v.join('|'):String(v);return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
fs.writeFileSync(__dirname+'/../artefacts/provider_catalogue_fictional.csv',[cols.join(',')].concat(D.catalogue.offers.map(o=>cols.map(c=>esc(o[c])).join(','))).join('\n')+'\n');
console.log('ok');
