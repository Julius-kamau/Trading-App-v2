const getEl = (id) => document.getElementById(id);
const getEls = (className) => document.getElementsByClassName(className);
const canvas = getEl('canvas');
const ctx = canvas.getContext('2d');
const canvasP = getEl('canvasP');
const ctxP = canvasP.getContext('2d');
const canvasO = getEl('canvasO');
const ctxO = canvasO.getContext('2d');
let currChart = [];
let currOderBook = {/*lastUpdated: new Date, */bid: [], ask: []};

//canvas.height
//canvas.width
//----UI----
//ORCHESTRATORS
function appendCanvasWidth() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
}
function appendCalibrations() {
    const width = canvasP.clientWidth;
    const height = canvasP.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    canvasP.width = width * dpr;
    canvasP.height = height * dpr;
    ctxP.scale(dpr, dpr);
}
function appendOrderBkCanvas() {
    const width = canvasO.clientWidth;
    const height = canvasO.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    canvasO.width = width * dpr;
    canvasO.height = height * dpr;
    ctxO.scale(dpr, dpr);
}
function drawCurrentPriceLine(lastCandle, scale, translate) {
    const y = canvas.clientHeight - ((lastCandle.close + translate) * scale);
    const color = lastCandle.close > lastCandle.open ? "#06331da3" : "#800020";
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.clientWidth, y);
    ctx.stroke();
    ctx.restore();
    ctxP.fillStyle = color;
    ctxP.fillRect(0, y - 8, canvasP.clientWidth, 16);
    ctxP.fillStyle = "#ffffff";
    ctxP.font = "bold 7px Arial";
    ctxP.fillText(lastCandle.close.toFixed(2), 6, y + 3);
}
function renderChart(chartName=null){
    let chart;
    if(chartName) chart = getChartFromStorage(chartName);
    else chart = currChart;
    const canvasConfig = createCanvasConfig(chart);
    let xOrdinate = 0;
    //currChart = chart;
    for(let i=canvasConfig.startIndex; i<=chart.length-1; i++){
        appendCandleToCanvas(chart[i],xOrdinate,5,canvasConfig.yScale,canvasConfig.yTranslate);
        xOrdinate = xOrdinate+5+1;
    }
    return canvasConfig;
}
//BUILDERS
function createCanvasConfig(chart){
    const cumulativePriceObj = {};
    const startIndex = getStartIndex(chart);
    const firstCandle = chart[startIndex];
    const highAndLow = getHighestNlowestPrice(chart, startIndex);
    const range = highAndLow.high - highAndLow.low;
    const yScale = calculateYscale(range);
    const yTranslate = calculateYtranslate(highAndLow.low, firstCandle.open, yScale);
    const canvasConfig = {startIndex: startIndex, yScale: yScale, yTranslate: yTranslate, range: range, high: highAndLow.high, low: highAndLow.low};
    return canvasConfig;
}
function createCumulativePriceObj(oderBook){
    const cumulativeBidRange = calcualteCumulativeRange(oderBook.bid);
    const cumulativeAskRange = calcualteCumulativeRange(oderBook.ask);
    const cumulativeRange = ()=>{
        let highAndLow = {high: 0, low: 0};
        if(cumulativeAskRange.maxPrice>cumulativeBidRange.maxPrice) highAndLow.high = cumulativeAskRange.maxPrice;
        else highAndLow.high = cumulativeBidRange.maxPrice;
        if(cumulativeBidRange.minPrice<cumulativeAskRange.minPrice) highAndLow.low = cumulativeBidRange.low;
        else highAndLow.low = cumulativeAskRange.low;
        return highAndLow;
    }
    const range = highAndLow.high - highAndLow.low;
    const niceSteps = calculateNiceStep(range, 6);
    let currentTickPrice = Math.ceil(highAndLow.low / niceSteps) * niceSteps;
    const tickPrices = [];
    while(currentTickPrice<=highAndLow.high){
       tickPrices.push(currentTickPrice);
       currentTickPrice+=niceSteps;
    }
    
}
//GETTERS
function getHighestNlowestPrice(chart, startIndex = 0) {
    const len = chart.length;
    if (len === 0 || startIndex < 0 || startIndex >= len) {
        return null;
    }
    const firstCandle = chart[startIndex];
    let highest = firstCandle.high;
    let lowest = firstCandle.low;
    for (let i = startIndex + 1; i < len; i++) {
        const candle = chart[i];
        const h = candle.high;
        const l = candle.low;
        if (h > highest) highest = h;
        if (l < lowest) lowest = l;
    }
    //console.log("highest n lowest: " + highest + lowest);
    const highNlow = { high: highest, low: lowest }
    return highNlow;
}
function getStartIndex(chart) {
    let startIndex, breathingRoom=15;
    const canvasMaxCandles = Math.floor(canvas.clientWidth/6); //i will a defult constant candle width of 5 for now
    const isTooLong = chart.length > (canvasMaxCandles-breathingRoom);
    if(isTooLong) startIndex = chart.length - (canvasMaxCandles-breathingRoom);
    else startIndex = 0;
    return startIndex;
}
function calculateYscale(range) {
    const yScale = (0.8*canvas.clientHeight)/range;
    return yScale;
}
function calculateYtranslate(low, firstCandleOpen, yScale) {
    let yTranslate = 0, translateToCanvasArea;
    if (!low || !firstCandleOpen) return yTranslate;
    yTranslate = ((0 - low) + (0.1*canvas.clientHeight));
    //console.log("y translate is " + yTranslate);
    return yTranslate;
}
function calculateNiceStep(range, targetTickCount=10) {
    const roughStep = range / targetTickCount;
    const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
    const normalizedStep = roughStep / magnitude;
    let niceMultiplier;
    if (normalizedStep <= 1.2) niceMultiplier = 1;
    else if (normalizedStep <= 2.2) niceMultiplier = 2;
    else if (normalizedStep <= 3.5) niceMultiplier = 2.5;
    else if (normalizedStep <= 7.5) niceMultiplier = 5;
    else niceMultiplier = 10;
    return niceMultiplier * magnitude;
}
function calcualteCumulativeRange(odersArr){
    let minPrice = Infinity;
    let maxPrice = -Infinity;
    let cumulativeVol = 0;
    for (const [val1, val2] of odersArr) {
        if (val1 < minPrice) minPrice = val1;
        if (val1 > maxPrice) maxPrice = val1;
        cumulativeVol += val2;
    }
    const priceRange = maxPrice - minPrice;
    console.log({ minPrice, maxPrice, range, cumulativeVol });
    return { minPrice, maxPrice, priceRange, cumulativeVol };
}
//VALIDATORS
//APPENDERS
function appendCandleToCanvas(candle, xCord, width, yScale=1, yTranslate=0){
    // Helper function to flip the Y coordinate upside down
    const canvasHeight = canvas.clientHeight;
    const getY = (price) => canvasHeight - ((price + yTranslate) * yScale);
    const isBullish = candle.close > candle.open;
    const tailWidth = Math.floor((1/5)*width);
    const midPoint = Math.floor(width/2);
    if(isBullish){
        ctx.fillStyle = "#06331da3";
        //Body:
        let bodyH = (candle.close - candle.open) * yScale;
        let bodyY = getY(candle.close); 
        ctx.fillRect(xCord, bodyY, width, bodyH);
        // Top Tail:
        let topTailH = (candle.high - candle.close) * yScale;
        let topTailY = getY(candle.high);
        ctx.fillRect(xCord + midPoint, topTailY, tailWidth, topTailH);
        // Bottom Tail:
        let bottomTailH = (candle.open - candle.low) * yScale;
        let bottomTailY = getY(candle.open);
        ctx.fillRect(xCord + midPoint, bottomTailY, tailWidth, bottomTailH);
    } else {
        ctx.fillStyle = "#800020";
        // Body:
        let bodyH = (candle.open - candle.close) * yScale;
        let bodyY = getY(candle.open); 
        ctx.fillRect(xCord, bodyY, width, bodyH);
        // Top Tail:
        let topTailH = (candle.high - candle.open) * yScale;
        let topTailY = getY(candle.high);
        ctx.fillRect(xCord + midPoint, topTailY, tailWidth, topTailH);
        // Bottom Tail:
        let bottomTailH = (candle.close - candle.low) * yScale;
        let bottomTailY = getY(candle.close);
        ctx.fillRect(xCord + midPoint, bottomTailY, tailWidth, bottomTailH);
    }
}
function drawPriceAxis(canvasHeight, scale, translate, lastCandle) {
    ctxP.clearRect(0, 0, canvasP.clientWidth, canvasHeight);
    const color = lastCandle.close > lastCandle.open ? "#06331da3" : "#800020";
    ctxP.fillStyle = color;
    ctxP.strokeStyle = color;
    ctxP.font = "7px Arial";
    const bottomPrice = -translate;
    const topPrice = (canvasHeight / scale) - translate;
    const priceStep = calculateNiceStep(topPrice - bottomPrice);
    let currentTickPrice = Math.ceil(bottomPrice / priceStep) * priceStep;
    ctxP.beginPath();
    while (currentTickPrice <= topPrice) {
        let tickY = canvasHeight - ((currentTickPrice + translate) * scale);
        ctxP.moveTo(0, tickY);
        ctxP.lineTo(2, tickY);
        ctxP.fillText(currentTickPrice.toFixed(2), 8, tickY + 3);
        currentTickPrice += priceStep;
    }
    ctxP.stroke();
}
//DELETERS
//MODIFIERS


//----DATA----
//BUILDERS
function createCandle(priceChange,wickUp,wickDown,isBullish){
    //{open,close,high,low}
    const isFirstCandle = currChart.length<1;
    let candle = {open: 0, close: 0, high: 0, low: 0};
    //calcualte candle open
    if(isFirstCandle) candle.open = Math.ceil(canvas.clientHeight/2);
    else candle.open = currChart[currChart.length-1].close;
    if(isBullish){
        //calculate candle close
        candle.close = candle.open + priceChange;
        //calculate candle high
        candle.high = candle.close + wickUp;
        //calculate candle low
        candle.low = candle.open - wickDown;
    }
    else{
        //calculate candle close
        candle.close = candle.open - priceChange;
        //calcualte candle high
        candle.high = candle.open + wickUp;
        //calcualte candle low
        candle.low = candle.close - wickDown;
    }
    //console.log(JSON.stringify(candle));
    return candle;
}
function createOder(price,size,id){
    const oder = [price, size, id];
    return oder;
}
//GETTERS
//VALIDATORS
function validateOder(oder){
    if(!Array.isArray(oder)) return false;
    return oder.length===3 && Number.isInteger(oder[0]) && Number.isInteger(oder[1]);
}
//APPENDERS
function pushCanleToChart(candle) {
    let lastCandle,isValid = false;
    if(currChart.length>0){
        lastCandle = currChart[currChart.length-1];
        isValid = lastCandle.close === candle.open;
        //console.log(lastCandle.close + " " + candle.open + isValid);
    }
    else if(currChart.length<1)
    {
        isValid = true;
    }
    if(isValid) currChart.push(candle);
    else console.error("price mismatch,could not append candle.IsValid: "+isValid);
    //console.log(JSON.stringify(chart));
}
function appendToOderBook(oder,bidORask,oderBookName){
    let isBuyORsell = bidORask === "bid" || bidORask === "ask";
    if(validateOder(oder) && isBuyORsell){
        currOderBook[bidORask].push(oder);
        console.log(JSON.stringify(currOderBook));
    } else {
        alert('invalid oder');
        return 'invalid Oder';
    }
}
//DELETERS
function truncateArrays() {
    //delete this function,its just experimental
    let bidArrMax=40,askArrMax=40,chartArrMax=100;
    if(currChart.length > chartArrMax) {
        currChart.splice(0, 1);
        let chartLen = currChart.length;
        console.log({chartLen});
    }
    if(currOderBook.bid.length > bidArrMax) currOderBook.bid.length = bidArrMax;
    if(currOderBook.ask.length > askArrMax) currOderBook.ask.length = askArrMax;
}
//MODIFIERS

//----DATABASE----
//BUILDERS
//GETTERS
function getChartFromStorage(chartName) {
    let chart = JSON.parse(localStorage.getItem(chartName));
    const isValid = validateChart(chart);
    if(isValid) return chart;
    else console.error("Error retreiving chart from storage.Maybe it dont exist");
}
function getOderBookFromStorage(oderBookName) {
    if(localStorage.getItem(oderBookName)){
        let oderBook = JSON.parse(localStorage.getItem(oderBookName));
        return oderBook;
    } else {
        console.error("Oder book for "+oderBookName+" could not be found.");
        return null;
    }
}
//VALIDATORS
function validateChart(data) {
      if (!Array.isArray(data) || data.length === 0) {
        alert("e: chart is not an Array");
        return false;
      }
      const len = data.length;
      for (let i = 0; i < len; i++) {
        const candle = data[i];
        if (typeof candle !== 'object' || candle === null) {
            alert("e: candle "+i+" is invalid");
          return false;
        }
        const o = candle.open;
        const c = candle.close;
        const h = candle.high;
        const l = candle.low;
        if (typeof o !== 'number' || typeof c !== 'number' || typeof h !== 'number' || typeof l !== 'number') {
            alert('e: one of the valued in candle '+i+' isnt a number');
          return false;
        }
        if (o - o + (c - c) + (h - h) + (l - l) !== 0) {
          return false;
        }
        if (h < l || h < o || h < c || l > o || l > c) {
          return false;
        }
      }
      return true;
}
//APPENDERS
function saveChartToLocalStorage(chart, chartName=null) {
    chart = currChart;
    if (validateChart(chart)) {
        let chartIndex = parseInt(localStorage.getItem('chartIndex') || '0');
        if(!chartName) chartName = 'chart' + chartIndex;
        if(!localStorage.getItem(chartName)) chartIndex++;
        localStorage.setItem(chartName, JSON.stringify(chart));
        localStorage.setItem('chartIndex', chartIndex);
        console.log("chartIndex is: " + chartIndex);
       // alert("saved.Chart name is " + chartName);
    }
}
//DELETERS
//MODIFIERS


try {
    appendCanvasWidth();
    appendCalibrations();
    appendOrderBkCanvas();
    let chartName = "chart3";
    //const oder2 = createOder(35, 36, "uID_5060");
    //appendToOderBook(oder2,'ask','chart4');
    if(getChartFromStorage(chartName)){
        currChart = getChartFromStorage(chartName);
        setInterval(() => {
            ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
            const candle = createCandle(Math.ceil(Math.random() * 50), Math.floor(Math.random() * 21), Math.floor(Math.random() * 13), Math.floor((Math.random() * 10) % 2));
            const bidoder = createOder(Math.ceil(Math.random() * 50), Math.floor(Math.random() * 21), "uID_5060");
            const askoder = createOder(Math.ceil(Math.random() * 50), Math.floor(Math.random() * 21), "uID_5060");
            //console.log("price change: "+(candle.open - candle.close));
            pushCanleToChart(candle);
            appendToOderBook(bidoder,'bid',chartName);
            appendToOderBook(askoder,'ask',chartName);
            //saveChartToLocalStorage(currChart, chartName);
            const canvasConfig = renderChart();
            drawPriceAxis(canvasP.clientHeight, canvasConfig.yScale, canvasConfig.yTranslate, currChart[currChart.length - 1]);
            drawCurrentPriceLine(currChart[currChart.length - 1], canvasConfig.yScale, canvasConfig.yTranslate);
            //REMEMBER TO DELETE THIS FUNCTION
            truncateArrays();
        }, 1000 / 2);
    }
    else{
        console.warn('chart could not be found.');
        console.log(localStorage.getItem(chartName));
        let shouldCreateChart = prompt('create a new chart and save to storage?');
        switch(shouldCreateChart) {
            case 'yes':
                alert('creating new chart');
                for(let i = 0; i<40; i++){
                    const candle = createCandle(Math.ceil(Math.random() * 50), Math.floor(Math.random() * 21), Math.floor(Math.random() * 13), Math.floor((Math.random() * 10) % 2));
                    pushCanleToChart(candle);
                }
                saveChartToLocalStorage(currChart, chartName);
                alert(chartName+" was created.reload to see if chart was saved");
                break;
            case 'No'||''||null:
                alert('okay,no chart will be created.Please reload page to start again');
        }
    };

} catch (error) {
    console.error(error);
}
