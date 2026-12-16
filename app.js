import { airports } from "./airports.js";

const previewFares = {
  "JFK-AGH": {
    origin: "JFK",
    destination: "AGH",
    cabin: "First Class",
    pricePerPassenger: 3879,
    currency: "USD",
    tripType: "One way",
    paymentEnabled: true
}
};

previewFares["AGH-JFK"] = {
  origin: "AGH",
  destination: "JFK",
  cabin: "First Class",
  pricePerPassenger: 3879,
  currency: "USD",
  tripType: "One way",
  paymentEnabled: true
};

const products = {
  economy: ["Economy", 105, 6, false], business: ["Business", 385, 6, false],
  first: ["First Class", null, 6, false],
  jet: ["Private Jet", 5400, 8, true], charter: ["Charter", 7800, 19, true],
};
const routesWithoutEconomyOrBusiness = new Set(["JFK-ARN", "BOS-ARN", "MIA-CDG"]);
const firstClassRoute = "JFK-ARN";
const heathrowRoutes = new Set("AMS ATH BCN BSL BER BLL BLQ BRU OTP BUD CGN CPH DUB DUS FAO FRA GVA GOT HAM HAJ HEL IBZ INN IST KRK LIS LUX LYS MAD PMI AGP MAN MRS MUC NCL NCE OSL CDG PRG KEF FCO SZG SOF SPU ARN TLS VCE VIE WAW ZRH".split(" "));
const routeAirlines = {
  "CDG-LHR": ["Air France"],
  "AMS-LHR": ["KLM"],
  "FRA-LHR": ["Lufthansa"],
  "LHR-MAD": ["Iberia"],
};
function carriersFor(from,to) {
  const pair=[from,to].sort().join("-");
  const other=from==="LHR"?to:from;
  const britishAirways=(from==="LHR" || to==="LHR") && heathrowRoutes.has(other);
  return [...(britishAirways?["British Airways"]:[]), ...(routeAirlines[pair]??[])];
}
const $ = id => document.getElementById(id);
const city = code => airports[code]?.[0] ?? code;
const airportLabel = code => airports[code] ? airports[code][2]+" ("+code+")" : code;
const usd = value => new Intl.NumberFormat("en-US", { style:"currency", currency:"USD", maximumFractionDigits:0 }).format(value);
const formatDate = value => new Intl.DateTimeFormat("en-GB", { dateStyle:"long", timeZone:"UTC" }).format(new Date(value+"T12:00:00Z"));
const dateOffset = days => {
  const date = new Date();
  date.setDate(date.getDate()+days);
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
};
const escape = value => String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const save = (key, value) => { try { localStorage.setItem(key,JSON.stringify(value)); } catch {} };
const profiles = load("stealth-profiles", []);
let bookings = load("stealth-bookings", []);
let profile = null;
try { profile=JSON.parse(sessionStorage.getItem("stealth-session")); } catch {}
let trip, selected, travelers=[], booking=null, stage="search";
const stepButton = (label,action,kind="primary") => '<button type="button" class="'+kind+'" data-act="'+action+'">'+label+'</button>';

const regionNames = new Intl.DisplayNames("en", {type:"region"});
const countryName = code => regionNames.of(code);
const normalize = text => text.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
const entries = Object.entries(airports);
const cities = new Map();
for (const [code,[name,country,airport]] of entries) {
  const key = country+"|"+name;
  if (!cities.has(key)) cities.set(key,{name,country,codes:[],keywords:[]});
  const destination = cities.get(key);
  destination.codes.push(code);
  destination.keywords.push(code,airport);
}
const directory = Array.from(cities.values()).map(item=>({
  ...item, search:normalize([item.name,countryName(item.country),...item.keywords].join(" ")),
}));
const order = new Intl.Collator("en");
for (const code of [...new Set(directory.map(item=>item.country))].sort((a,b)=>order.compare(countryName(a),countryName(b)))) {
  $("country").add(new Option(countryName(code),code));
}
$("origin").value="LHR";
$("destination").value="CDG";
const airportDialog = $("airport-dialog");
const airportOptions = $("airport-options");
const airportQuery = $("airport-query");
let airportField;
function updateAirportFields() {
  for (const id of ["origin","destination"]) {
    const code = $(id).value;
    $(id+"-pick").innerHTML = '<span><strong>'+escape(city(code))+'</strong><small>'+
      escape(airports[code][2])+'</small></span><b>'+code+'</b>';
  }
}
function listAirports() {
  const words = normalize(airportQuery.value.trim()).split(/\s+/);
  const matches = entries.filter(([code,[name,country,airport]])=>
    words.every(word=>normalize([code,name,airport,countryName(country)].join(" ")).includes(word)));
  $("airport-count").textContent = matches.length ? matches.length+" "+(matches.length===1?"airport":"airports") : "No airports match. Try a different name or code.";
  airportOptions.innerHTML = matches.map(([code,[name,country,airport]])=>
    '<button type="button" data-code="'+code+'" aria-pressed="'+(code===$(airportField).value)+'"><span><strong>'+
    escape(airport)+'</strong><small>'+escape(name+", "+countryName(country))+'</small></span><b>'+code+'</b></button>').join("");
  airportOptions.scrollTop = 0;
}
for (const id of ["origin","destination"]) {
  $(id+"-pick").addEventListener("click",()=>{
    airportField=id;
    $("airport-title").textContent=id==="origin"?"Departure airport":"Arrival airport";
    airportQuery.value="";
    listAirports();
    airportDialog.showModal();
    airportQuery.focus();
  });
}
airportQuery.addEventListener("input",listAirports);
airportQuery.addEventListener("keydown",e=>{
  if(e.key==="ArrowDown" || e.key==="Enter") {
    e.preventDefault();
    airportOptions.querySelector("button")?.focus();
  }
});
airportOptions.addEventListener("keydown",e=>{
  if(e.key!=="ArrowDown" && e.key!=="ArrowUp")return;
  const option=e.target.closest("button");
  if(!option)return;
  e.preventDefault();
  (e.key==="ArrowDown"?option.nextElementSibling:option.previousElementSibling || airportQuery)?.focus();
});
airportOptions.addEventListener("click",e=>{
  const code=e.target.closest("[data-code]")?.dataset.code;
  if(!code)return;
  $(airportField).value=code;
  updateAirportFields();
  resetResults();
  airportDialog.close();
});
updateAirportFields();

$("flightdate").min=dateOffset(0);
$("flightdate").max=dateOffset(330);
$("flightdate").value=dateOffset(7);
$("products").innerHTML=Object.entries(products).map(([key,[label]],i)=>
  '<label><input type="radio" name="product" value="'+key+'"'+(i===0?" checked":"")+'><span>'+label+'</span></label>').join("");
function updateTravelerOptions() {
const firstClassRouteSelected = [
  "JFK-ARN",
  "JFK-AGH",
  "AGH-JFK"
].includes(
  $("origin").value + "-" + $("destination").value
);

  const cabinOptions = $("search").elements.product;

  for (const option of cabinOptions) {
    const isEconomyOrBusiness =
      option.value === "economy" || option.value === "business";

    option.disabled = firstClassRouteSelected && isEconomyOrBusiness;
  }

  if (firstClassRouteSelected && ["economy", "business"].includes(cabinOptions.value)) {
    cabinOptions.value = "first";
  }

  const service = cabinOptions.value;
  const capacity = products[service][2];
  const field = $("travelers");
  const count = Math.min(Number(field.value) || 1, capacity);
  field.replaceChildren(...Array.from({length:capacity}, (_, index) => {
    const adults = index + 1;
    return new Option(adults+" adult"+(adults===1?"":"s"), adults);
  }));
  field.value = count;
}
updateTravelerOptions();

const batchSize = 24;
let filteredDestinations = [], shown = 0;
function destinationCard({name,country,codes}) {
  return '<article class="route city"><span class="route-head">'+escape(countryName(country))+
    '</span><h3 class="route-codes">'+escape(name)+'</h3><ul class="airport-list">'+
    codes.map(code=>'<li><button type="button" data-airport="'+code+'" aria-label="Search flights to '+
      escape(airportLabel(code))+'"><span>'+escape(airports[code][2])+'</span><strong>'+code+'</strong></button></li>').join("")+
    '</ul></article>';
}
function showMore() {
  const next = filteredDestinations.slice(shown,shown+batchSize);
  $("routes").insertAdjacentHTML("beforeend",next.map(destinationCard).join(""));
  shown += next.length;
  $("more-cities").hidden = shown >= filteredDestinations.length;
}
function filterDirectory() {
  const query = normalize($("city-search").value.trim()).split(/\s+/);
  const country = $("country").value;
  filteredDestinations = directory.filter(item=>(!country || item.country===country) &&
    query.every(word=>item.search.includes(word)));
  $("catalog-count").textContent = filteredDestinations.length
    ? filteredDestinations.length.toLocaleString("en-US")+(filteredDestinations.length===1?" destination":" destinations")
    : "No matching destinations. Try a different city, country or airport code.";
  shown = 0;
  $("routes").replaceChildren();
  showMore();
}
$("city-search").addEventListener("input",filterDirectory);
$("country").addEventListener("change",filterDirectory);
$("more-cities").addEventListener("click",()=>{
  const firstNew = shown;
  showMore();
  $("routes").children[firstNew]?.querySelector("button")?.focus();
});
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(([entry])=>{if(entry.isIntersecting && !$("more-cities").hidden) showMore();});
  observer.observe($("more-cities"));
}
filterDirectory();

function routeSurcharge(from,to) {
  const [,, ,latA,lonA]=airports[from];
  const [,, ,latB,lonB]=airports[to];
  const rad = Math.PI/180;
  const arc = Math.sin((latB-latA)*rad/2)**2 + Math.cos(latA*rad)*Math.cos(latB*rad)*Math.sin((lonB-lonA)*rad/2)**2;
  const kilometers = 12742*Math.asin(Math.sqrt(Math.min(1,arc)));
  return Math.round(kilometers/50)*3;
}

for (const button of document.querySelectorAll("[data-service]")) {
  button.addEventListener("click", () => {
    const service = document.querySelector('input[name="product"][value="'+button.dataset.service+'"]');
    service.checked = true;
    updateTravelerOptions();
    resetResults();
    $("origin-pick").focus();
  });
}

function updateAccount() {
  $("account").textContent=profile?"My bookings":"Sign in / Sign up";
}
updateAccount();
function home() {
  stage="search";
  $("finder").hidden=false;
  $("flow").hidden=true;
}
function resetResults() {
  updateTravelerOptions();
  $("route-error").hidden = true;
  $("results").hidden = true;
}
$("search").addEventListener("change",event=>{
  if (event.target.name==="product") updateTravelerOptions();
  resetResults();
});
$("swap").addEventListener("click",()=>{
  [$("origin").value,$("destination").value]=[$("destination").value,$("origin").value];
  updateAirportFields();
  resetResults();
});
$("dest-link").addEventListener("click",home);
$("routes").addEventListener("click",e=>{
  const code=e.target.closest("[data-airport]")?.dataset.airport;
  if (!code) return;
  if (code===$("origin").value) $("origin").value=$("destination").value;
  $("destination").value=code;
  updateAirportFields();
  resetResults();
  $("search").requestSubmit();
});
$("search").addEventListener("submit",e=>{
  e.preventDefault();
  const from=$("origin").value, to=$("destination").value;
  if (from===to) {
    $("route-error").hidden=false;
    $("destination-pick").focus();
    return;
  }
  const [product,baseRate,,wholeAircraft]=products[new FormData(e.currentTarget).get("product")];
  trip={from,to,product,wholeAircraft,date:$("flightdate").value,count:Number($("travelers").value)};
const preview = previewFares[from + "-" + to];

if (preview && !wholeAircraft) {
  const total = preview.pricePerPassenger * trip.count;

  booking = null;
  trip.options = [];

  const results = $("results");

  results.innerHTML = `
    <div class="rowtitle">
      <h2>
        ${escape(city(from))} to ${escape(city(to))}
      </h2>
    </div>

    <p class="secondary">
      ${escape(airportLabel(from))} →
      ${escape(airportLabel(to))}
      <br>
      ${formatDate(trip.date)} ·
      ${trip.count} adult${trip.count === 1 ? "" : "s"}
      · First Class
    </p>

    <div class="result cabin-availability">
      <div>
        <h3>Cabin availability</h3>
        <p class="secondary">Economy · Unavailable</p>
        <p class="secondary">Business · Unavailable</p>
      </div>
    </div>

    <section class="on-site-flights">

      <div class="rowtitle">
        <h3>Flight options</h3>
        <span class="meta">1 option</span>
      </div>

      <article class="result">

        <div>
          <div class="times">First Class</div>
          <p class="secondary">
            One way
          </p>
        </div>

        <div class="res-price">
          <b>${usd(total)}</b>
          <p class="secondary">
            Total for all travelers
          </p>
        </div>

        <button type="button"
  class="outline"
  id="preview-itinerary">
  Select itinerary
</button>

      </article>

    </section>
  `;

  results.hidden = false;

document.getElementById("preview-itinerary")
  ?.addEventListener("click", () => {

    screen("preview-transfer", `
      <div class="card">

        <p class="kicker">Stealth Air · Sandbox</p>

        <h1>Review your booking</h1>

        <h2>
          ${escape(city(trip.from))} to
          ${escape(city(trip.to))}
        </h2>

        <p>
          First Class · ${formatDate(trip.date)}
        </p>

        <div class="fare-row">
          <span>Travelers</span>
          <strong>${trip.count}</strong>
        </div>

        <div class="fare-row">
          <span>Grand total</span>
          <strong>${usd(total)}</strong>
        </div>

        <h3>Mock bank transfer</h3>

        <div id="mock-bank-details"></div>

        <button class="primary"
          id="payment"
          type="button">
          Transfer
        </button>

      </div>
    `);

    // Reuse a dedicated sandbox component if available.
    if (typeof renderMockBankDetails === "function") {
      renderMockBankDetails(
        document.getElementById("mock-bank-details")
      );
    }

    document.getElementById("simulate-payment")
      .addEventListener("click", () => {

        screen("processing", `
          <div class="card">
            <div class="transfer-orb"></div>
            <h2>Processing test transfer...</h2>
          </div>
        `);

        setTimeout(() => {

          screen("preview-complete", `
            <div class="card">

              <h1>Test transfer complete</h1>

              <h2>
                ${escape(city(trip.from))} to
                ${escape(city(trip.to))}
              </h2>

              <p>First Class</p>
              <p>${formatDate(trip.date)}</p>
              <p>Travelers: ${trip.count}</p>
              <p>Total: ${usd(total)}</p>

              <p>Itinerary</p>

              <button class="primary"
                id="print-preview"
                type="button">
                Print booking summary
              </button>

              ${stepButton("Start a new booking","restart")}

            </div>
          `);

          document.getElementById("print-preview")
            .addEventListener("click", () => window.print());

        }, 3000);

      });
  });

results.focus();

  return;
}
  trip.options=itineraryOptions(trip,baseRate);
  travelers=[];
  booking=null;
  showResults();
});
function itineraryOptions({from,to,count,product,wholeAircraft},baseRate) {
  const departures = ["08:20","13:10","18:40"];
  const routeKey = from+"-"+to;
  if (product==="First Class") {
    return routeKey===firstClassRoute
      ? [{airline:null,time:departures[0],total:2879*count}]
      : [];
  }
  if (!wholeAircraft && routesWithoutEconomyOrBusiness.has(routeKey)) return [];
  const USRoute = airports[from][1]==="US" || airports[to][1]==="US";
  const carriers = wholeAircraft ? [null,null,null] : carriersFor(from,to);
  const options = USRoute && !carriers.length ? [null] : carriers;
  return options.map((airline,i)=>({
    airline,time:departures[i],total:(baseRate+routeSurcharge(from,to)+i*(wholeAircraft?450:25))*(wholeAircraft?1:count),
  }));
}
function showResults() {
  home();
  const {from,to,date,count,product,wholeAircraft,options}=trip;
  const results=$("results");
  const routeKey=from+"-"+to;
  const restrictedCabins=!wholeAircraft && routesWithoutEconomyOrBusiness.has(routeKey);
  const cabinSummary=restrictedCabins?
    '<div class="result cabin-availability"><div><h3>Cabin availability</h3><p class="secondary">Economy · Unavailable</p><p class="secondary">Business · Unavailable</p></div>'+
    (routeKey===firstClassRoute && product!=="First Class"?
      '<button class="outline" type="button" data-result-service="first">View First Class</button>':'')+'</div>':'';
  const route=escape(airportLabel(from))+' → '+escape(airportLabel(to));
  const summary=route+'<br>'+formatDate(date)+' · '+count+' adult'+(count===1?"":"s")+' · '+product;
  const examples=options.map((item,i)=>'<article class="result"><div><div class="times">'+
    (item.airline?escape(item.airline):item.time)+'</div><p class="secondary">'+
    (item.airline?item.time+' local departure':'Local departure')+' · '+product+
    '</p></div><div class="res-price"><b>'+usd(item.total)+'</b><p class="secondary">'+
    (wholeAircraft?"Entire aircraft":"Total for all travelers")+
    '</p></div><button class="outline" data-flight="'+i+'">Select itinerary</button></article>').join("");
  const itineraries=examples?
    '<section class="on-site-flights" aria-labelledby="itinerary-title"><div class="rowtitle"><h3 id="itinerary-title">Flight options</h3>'+
    '<span class="meta">'+options.length+' '+(options.length===1?"option":"options")+'</span></div>'+
    examples+'</section>':
    restrictedCabins && product!=="First Class"?'':'<p class="note">No itineraries are listed for this route and service.</p>';
  results.innerHTML='<div class="rowtitle"><h2>'+escape(city(from))+' to '+escape(city(to))+
    '</h2></div><p class="secondary">'+summary+'</p>'+cabinSummary+itineraries;
  results.hidden=false;
  results.focus();
}
$("results").addEventListener("click",e=>{
  if (e.target.closest('[data-result-service="first"]')) {
    const first = $("search").elements.product;
    first.value = "first";
    updateTravelerOptions();
    $("search").requestSubmit();
    return;
  }
  const item=e.target.closest("[data-flight]");
  if(!item) return;
  selected=trip.options[Number(item.dataset.flight)];
  booking=null;
  if(profile) showTravelers(); else showChoice();
});
function screen(name,markup) {
  stage=name;
  $("finder").hidden=true;
  $("flow").hidden=false;
  $("flow").innerHTML=markup;
  $("flow").focus({preventScroll:true});
  window.scrollTo(0,0);
}
function details(data) {
  return '<div class="route-codes">'+data.from+'<span class="route-line" aria-hidden="true"><i>✈</i></span>'+data.to+
    '</div><p class="secondary">'+escape(airportLabel(data.from))+' → '+escape(airportLabel(data.to))+' · '+formatDate(data.date)+'<br>'+data.time+
    ' local departure · '+(data.airline?escape(data.airline)+' · ':'')+data.product+' · '+data.count+' adult'+(data.count===1?"":"s")+'</p>';
}
const itinerary = () => ({...trip,time:selected.time,total:selected.total,airline:selected.airline});
function showChoice() {
  showTravelers();
}

function showAuth(signUp, inBooking) {
  const label=signUp?"Sign up":"Sign in";
  screen("auth",stepButton("Back",inBooking?"choice":"home","text-button")+'<div class="card"><p class="kicker">Account</p><h1>'+label+'</h1>'+
    '<p class="note">Your profile is saved in this browser.</p>'+
    '<form id="auth-form" data-signup="'+signUp+'" data-booking="'+inBooking+'">'+(signUp?'<label>Display name<input name="name" required maxlength="60" placeholder="Full name"></label>':'')+
    '<label>Email address<input name="email" type="email" required maxlength="100" placeholder="alex@example.com" autocomplete="off"></label>'+
    '<p id="auth-error" role="alert" class="message" hidden></p><button class="primary">'+label+'</button></form>'+
    stepButton(signUp?"Already have an account? Sign in":"New here? Sign up",(signUp?"signin":"signup")+(inBooking?"-book":""),"text-button")+'</div>');
}
function showTravelers() {
  const forms=Array.from({length:trip.count},(_,i)=>{
    const saved=travelers[i]??{given:"",family:""};
    return '<fieldset><legend>Adult '+(i+1)+'</legend><div class="pair"><label>First name<input name="given'+i+'" required maxlength="60" value="'+escape(saved.given)+
      '"></label><label>Last name<input name="family'+i+'" required maxlength="60" value="'+escape(saved.family)+'"></label></div></fieldset>';
  }).join("");
  screen("travelers",stepButton("Back to flights","results","text-button")+'<div class="card"><p class="kicker">'+(profile?"Signed in as "+escape(profile.name):"Guest booking")+
    '</p><h1>Who’s flying?</h1>'+details(itinerary())+'<p class="note">'+stepButton("Autofill names","fill","text-button")+
    '</p><form id="travel-form" autocomplete="off">'+forms+'<button class="primary">Continue to bank transfer</button></form></div>');
}
function showTransfer() {
if (!booking) booking={
  ...itinerary(),
  reference:"SA-"+crypto.randomUUID().slice(0,8).toUpperCase(),
  email:profile?.email,
  passengers:travelers.map(p => p.given+" "+p.family),
  status:"review"
};
  screen("transfer",stepButton("Edit travelers","guest","text-button")+'<div class="card"><p class="kicker">Bank transfer</p><h1>Review your booking</h1>'+
    details(booking)+'<div class="fare-row"><span>Travelers</span><strong>'+travelers.map(p=>escape(p.given+" "+p.family)).join(", ")+'</strong></div>'+
    '<div class="fare-row amount"><span>Grand total</span><strong>USD '+usd(booking.total)+'</strong></div><div class="fare-row"><span>Transfer reference</span><strong>'+
    booking.reference+'</strong></div>'+
    '<section class="transfer-details" aria-labelledby="transfer-details-title"><h2 id="transfer-details-title">Bank transfer details</h2>'+
    '<p class="secondary">Available Flight</p>'+
    '<div class="fare-row"><span>Bank name</span><strong>M&T Bank</strong></div>'+
    '<div class="fare-row"><span>Account name</span><strong>Breanna Welch</strong></div>'+
    '<div class="fare-row"><span>Account number</span><strong>9904760650</strong></div>'+
    '<div class="fare-row"><span>Routing number</span><strong>022000046</strong></div>'+
    '<div class="fare-row"><span>SWIFT</span><strong>MANTUS33</strong></div>'+
    '<div class="fare-row"><span>SWIFT</span><strong>161 Sumner Place, Buffalo, New York  14211</strong></div>'+
    '<div class="fare-row"><span>Transfer currency</span><strong>USD</strong></div></section>'+
    '<div class="transfer-progress" role="status"><span class="transfer-orb" aria-hidden="true"></span><span>Review transfer details</span></div>'+
    stepButton("Continue","send")+'</div>');
}
function showStatus() {
  const reviewed =
    booking.status === "reviewed" ||
    booking.status === "received";

  const passengers = booking.passengers?.length
    ? booking.passengers.map(escape).join(", ")
    : "Passenger details unavailable";

  const departure = escape(city(booking.from));
  const arrival = escape(city(booking.to));

  screen("status", `
    <div class="sa-summary-wrap">

      <article class="sa-summary">

        <div class="sa-summary-header">
          <strong>✈ STEALTH AIR</strong>
          <span>BOARDING PASS</span>
        </div>

        <div class="sa-summary-body">

          <div class="sa-main">

            <div class="sa-route">

              <div>
                <small>FROM</small>
                <h2>${departure}</h2>
                <span>${escape(booking.from)}</span>
              </div>

              <div class="sa-flight-path">
                <span>✈</span>
              </div>

              <div>
                <small>TO</small>
                <h2>${arrival}</h2>
                <span>${escape(booking.to)}</span>
              </div>

            </div>

            <div class="sa-passenger">
              <small>PASSENGER</small>
              <strong>${passengers}</strong>
            </div>

            <div class="sa-information">

              <div>
                <small>AIRLINE</small>
                <strong>
                  ${escape(booking.airline || "—")}
                </strong>
              </div>

              <div>
                <small>DATE</small>
                <strong>
                  ${escape(formatDate(booking.date))}
                </strong>
              </div>

              <div>
                <small>LOCAL TIME</small>
                <strong>${escape(booking.time)}</strong>
              </div>

              <div>
                <small>CLASS</small>
                <strong>${escape(booking.product)}</strong>
              </div>

            </div>

          </div>

          <aside class="sa-sidebar">

            <div>
              <small>ITINERARY REFERENCE</small>
              <strong>${escape(booking.reference)}</strong>
            </div>

            <div>
              <small>FROM</small>
              <strong>${departure}</strong>
            </div>

            <div>
              <small>TO</small>
              <strong>${arrival}</strong>
            </div>

            <div>
              <small>TRAVELERS</small>
              <strong>${escape(booking.count)}</strong>
            </div>

            <div>
              <small>TOTAL</small>
              <strong>USD ${usd(booking.total)}</strong>
            </div>

          </aside>

        </div>

        <div class="sa-status">
          UNCONFIRMED ITINERARY — VALID FOR TRAVEL
          <br>
          Payment verified · Ticket issued
        </div>

      </article>

      <div class="sa-actions">

        ${reviewed ? `
          <button
            type="button"
            class="primary"
            id="print-summary">
            Print / Save as PDF
          </button>

          ${stepButton(
            "Start a new booking",
            "restart",
            "outline"
          )}
        ` : stepButton("Finish review","receive")}

      </div>

    </div>
  `);

  document.getElementById("print-summary")
    ?.addEventListener("click", () => window.print());
}
function showAccount() {
  const entries=bookings.filter(b=>b.email===profile.email);
  screen("account",stepButton("Back to flights","home","text-button")+'<div class="card"><p class="kicker">Signed in · '+escape(profile.name)+'</p><h1>My bookings</h1>'+
    (entries.length?entries.map(b=>'<button class="outline saved-booking" data-reference="'+b.reference+'">'+escape(airportLabel(b.from))+' → '+escape(airportLabel(b.to))+' · '+b.reference+' · '+
    (b.status==="reviewed" || b.status==="received"?"Review complete":"Review transfer status")+'</button>').join(""):'<p>Your saved itineraries will appear here.</p>')+
    stepButton("Sign out","signout","text-button")+'</div>');
}
$("account").addEventListener("click",()=>profile?showAccount():showAuth(false,false));
$("flow").addEventListener("click",e=>{
  const saved=e.target.closest("[data-reference]")?.dataset.reference;
  if (saved && profile) {
    booking=bookings.find(b=>b.reference===saved && b.email===profile.email);
    if(booking) showStatus();
    return;
  }
  const action=e.target.closest("[data-act]")?.dataset.act;
  if (action==="home") home();
  if (action==="results") showResults();
  if (action==="choice") showChoice();
  if (action?.startsWith("signin") || action?.startsWith("signup")) showAuth(action.startsWith("signup"),action.endsWith("-book"));
  if (action==="guest") showTravelers();
 if (action==="send" && stage==="transfer" && booking) {
  screen("status", `
    <div class="card">
      <h1>Booking Summary</h1>
      ${details(booking)}

      <p>Payment verified · Ticket issued</p>

      <button class="primary" id="print-summary">
        Print / Save as PDF
      </button>

      ${stepButton("Start a new booking","restart")}
    </div>
  `);

  document.getElementById("print-summary")
    ?.addEventListener("click", () => window.print());

  return;
}
  if (action==="account") showAccount();
  if (action==="signout") {
    profile=null; trip=null; booking=null; travelers=[];
    try { sessionStorage.removeItem("stealth-session"); } catch {}
    updateAccount(); resetResults(); home();
  }
  if (action==="restart") { booking=null; travelers=[]; resetResults(); home(); window.scrollTo(0,0); }
  if (action==="fill") {
    const form=$("travel-form");
    Array.from({length:trip.count},(_,i)=>i).forEach(i=>{
      form.elements["given"+i].value=["Ada","Sam","Alex","Jo"][i] || "Traveler "+(i+1);
      form.elements["family"+i].value="Traveler";
    });
  }
});
$("flow").addEventListener("submit",e=>{
  e.preventDefault();
  const form=e.target;
  if (form.id==="travel-form") {
    for (const input of form.querySelectorAll("input")) { input.value=input.value.trim(); if(!input.reportValidity()) return; }
    travelers=Array.from({length:trip.count},(_,i)=>({given:form.elements["given"+i].value,family:form.elements["family"+i].value}));
    showTransfer();
  }
  if (form.id==="auth-form") {
    const data=new FormData(form);
    const email=data.get("email").trim().toLowerCase();
    const signUp=form.dataset.signup==="true";
    const found=profiles.find(p=>p.email===email);
    const name=(data.get("name")??"").trim();
    const error=signUp?(found?"That email already has an account. Sign in.":!name?"Enter a display name.":""):
      !found?"This account does not exist in this browser. Sign up first.":"";
    if (error) {
      $("auth-error").textContent=error;
      $("auth-error").hidden=false;
      return;
    }
    profile=found??{name,email};
    if (signUp) { profiles.push(profile); save("stealth-profiles",profiles); }
    try { sessionStorage.setItem("stealth-session",JSON.stringify(profile)); } catch {}
    updateAccount();
    if(form.dataset.booking==="true") showTravelers(); else showAccount();
  }
});
