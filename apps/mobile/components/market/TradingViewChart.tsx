import { useEffect, useMemo, useRef, type ComponentType, type Ref } from "react";
import { View } from "react-native";
import { WebView as RNWebView } from "react-native-webview";
import type { AndroidWebViewProps, IOSWebViewProps } from "react-native-webview/lib/WebViewTypes";
import { diagramTypeScale, withAlpha } from "@vedic-patro/design-tokens";
import { haptics } from "@vedic-patro/ui/motion";
import { openInApp } from "@/lib/open-in-app";
import { useThemeColors } from "@/lib/theme-context";
import type { Candle } from "./chart-math";
import { LIGHTWEIGHT_CHARTS_JS } from "./generated/lightweight-charts";

type WebHandle = { injectJavaScript: (js: string) => void };
/** The package's props type also merges the Windows props, which collapses to `never` against React Native 0.88's types. */
const WebView = RNWebView as unknown as ComponentType<IOSWebViewProps & AndroidWebViewProps & { ref?: Ref<WebHandle> }>;

/** What the finger(s) point at: one day (`at`), or the stretch from `from` to `at`. */
export type ChartPick = { at: number; from?: number } | null;

/**
 * The price chart drawn by TradingView's Lightweight Charts in a web view, Revolut style: the
 * chosen range fills the width (no drag or pinch), one finger reads the day under it, two fingers
 * read the stretch between them. The page reads `onPick` for its header.
 */
export function TradingViewChart({
  labels,
  candles,
  lines,
  mode,
  visible,
  height,
  baseline,
  up,
  down,
  decimals,
  onPick,
}: {
  labels: string[];
  candles?: Candle[];
  lines: { color: string; values: number[] }[];
  mode: "candle" | "line";
  visible: number;
  height: number;
  baseline?: number;
  up: string;
  down: string;
  /** Decimals on the price axis. */
  decimals: number;
  onPick: (pick: ChartPick) => void;
}) {
  const colors = useThemeColors();
  const web = useRef<WebHandle>(null);
  const loaded = useRef(false);
  const html = useMemo(() => page(), []);

  const payload = useMemo(
    () =>
      JSON.stringify({
        labels,
        mode: mode === "candle" && candles ? "candle" : "line",
        visible,
        baseline: baseline !== undefined && Number.isFinite(baseline) ? baseline : null,
        dp: decimals,
        candles: candles?.map((k) => [k.o, k.h, k.l, k.c, k.v]) ?? null,
        lines: lines.map((s) => ({ color: s.color, top: withAlpha(s.color, 0.32), bottom: withAlpha(s.color, 0), values: s.values })),
        c: {
          text: colors.mutedForeground,
          fg: colors.foreground,
          grid: withAlpha(colors.border, 0.6),
          up,
          down,
          upSoft: withAlpha(up, 0.3),
          downSoft: withAlpha(down, 0.3),
          upBand: withAlpha(up, 0.14),
          downBand: withAlpha(down, 0.14),
          ring: colors.background,
        },
      }),
    [labels, candles, lines, mode, visible, baseline, decimals, colors, up, down],
  );
  // Redraw only when the data or colours change: a redraw under a finger would lose its touch.
  const sent = useRef("");
  const send = () => {
    if (sent.current === payload) return;
    sent.current = payload;
    web.current?.injectJavaScript(
      `try{window.__set(${payload})}catch(e){window.ReactNativeWebView.postMessage(JSON.stringify({err:String(e&&e.stack||e)}))}true;`,
    );
  };
  useEffect(() => {
    if (loaded.current) send();
  });

  return (
    <View style={{ height }}>
      <WebView
        ref={web}
        source={{ html }}
        originWhitelist={["*"]}
        style={{ flex: 1, backgroundColor: "transparent" }}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        javaScriptEnabled
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={(r) => {
          // The chart never leaves its own page: any link opens in the reader instead.
          if (/^(about|data|blob):/i.test(r.url)) return true;
          if (/^https?:/i.test(r.url)) openInApp(r.url);
          return false;
        }}
        onLoadEnd={() => {
          loaded.current = true;
          sent.current = "";
          send();
        }}
        onMessage={(e) => {
          let m: { at?: number; from?: number; err?: string };
          // A non-JSON message (any script in the page may post) must not throw: that is fatal in release.
          try {
            m = JSON.parse(e.nativeEvent.data) as typeof m;
          } catch {
            return;
          }
          if (m.err) {
            console.warn(`[market chart] ${m.err}`);
            return;
          }
          if (m.at !== undefined) haptics.tick();
          onPick(m.at === undefined ? null : { at: m.at, ...(m.from !== undefined ? { from: m.from } : {}) });
        }}
      />
    </View>
  );
}

function page(): string {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body{margin:0;height:100%;background:transparent;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#c{position:absolute;inset:0}.o{position:absolute;display:none;pointer-events:none}.l{top:0;width:1.5px}.d{width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-radius:6px;border:2px solid;box-sizing:border-box}</style></head>
<body><div id="c"></div><div class="o" id="band" style="top:0"></div><div class="o l" id="l0"></div><div class="o l" id="l1"></div><div class="o d" id="d0"></div><div class="o d" id="d1"></div>
<script>${LIGHTWEIGHT_CHARTS_JS.replace(/<\/script/gi, "<\\/script")}</script>
<script>${APP_JS}</script></body></html>`;
}

/** Runs in the web view: draws the chart and turns touches into picks for the app. */
const APP_JS = `window.onerror=function(m,f,l){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({err:String(m)+' @'+l}))};
(function(){
var L=LightweightCharts,el=document.getElementById('c'),chart=null,main=null,P=null,n=0,closes=[],last='';
var $=function(id){return document.getElementById(id)};
function post(m){var k=(m.from==null?'':m.from)+':'+(m.at==null?'':m.at);if(k===last)return;last=k;window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(m))}
function fmt(v){return v.toLocaleString('en-US',{minimumFractionDigits:P.dp,maximumFractionDigits:P.dp})}
function label(t){return P.labels[t-1]||''}
// Ticks right at the edges would be cut in half by the chart's border.
function tick(t){var i=t-1,lo=Math.max(0,n-P.visible);if(i<lo+2||i>n-3)return '';return label(t).replace(/,\\s*\\S+$/,'')}
window.__set=function(p){
  P=p;n=p.labels.length;if(chart){chart.remove();chart=null}if(!n)return;
  chart=L.createChart(el,{autoSize:true,
    layout:{background:{type:'solid',color:'transparent'},textColor:p.c.text,fontSize:${diagramTypeScale.sm},attributionLogo:false,fontFamily:'-apple-system,system-ui,Roboto,sans-serif'},
    grid:{vertLines:{visible:false},horzLines:{color:p.c.grid}},
    rightPriceScale:{borderVisible:false,scaleMargins:{top:0.1,bottom:p.mode==='candle'?0.24:0.06}},
    timeScale:{borderVisible:false,fixLeftEdge:true,fixRightEdge:true,tickMarkFormatter:tick,tickMarkMaxCharacterLength:11},
    localization:{timeFormatter:label,priceFormatter:fmt},
    crosshair:{mode:L.CrosshairMode.Magnet,vertLine:{color:p.c.fg,width:1,style:L.LineStyle.Dashed,labelBackgroundColor:p.c.fg},horzLine:{color:p.c.fg,width:1,style:L.LineStyle.Dashed,labelBackgroundColor:p.c.fg}},
    handleScroll:false,handleScale:false});
  if(p.mode==='candle'){
    closes=p.candles.map(function(k){return k[3]});
    main=chart.addSeries(L.CandlestickSeries,{upColor:p.c.up,downColor:p.c.down,borderVisible:false,wickUpColor:p.c.up,wickDownColor:p.c.down});
    main.setData(p.candles.map(function(k,i){return{time:i+1,open:k[0],high:k[1],low:k[2],close:k[3]}}));
    var vol=chart.addSeries(L.HistogramSeries,{priceScaleId:'vol',priceFormat:{type:'volume'},lastValueVisible:false,priceLineVisible:false});
    chart.priceScale('vol').applyOptions({scaleMargins:{top:0.8,bottom:0}});
    vol.setData(p.candles.map(function(k,i){return{time:i+1,value:k[4],color:k[3]>=k[0]?p.c.upSoft:p.c.downSoft}}));
  }else{
    closes=p.lines[0]?p.lines[0].values:[];
    p.lines.forEach(function(s,k){
      var o=k===0?chart.addSeries(L.AreaSeries,{lineColor:s.color,topColor:s.top,bottomColor:s.bottom,lineWidth:2,lineType:L.LineType.Curved,crosshairMarkerRadius:5,crosshairMarkerBorderColor:p.c.ring,crosshairMarkerBorderWidth:2})
        :chart.addSeries(L.LineSeries,{color:s.color,lineWidth:2,lineType:L.LineType.Curved,priceLineVisible:false,crosshairMarkerRadius:4});
      o.setData(s.values.map(function(v,i){return{time:i+1,value:v}}));
      if(k===0)main=o;
    });
  }
  if(p.baseline!=null&&main)main.createPriceLine({price:p.baseline,color:p.c.text,lineWidth:1,lineStyle:L.LineStyle.Dashed,axisLabelVisible:false});
  chart.timeScale().setVisibleLogicalRange({from:Math.max(0,n-p.visible)-0.5,to:n-0.5});
};
function idx(x){if(!chart)return null;var l=chart.timeScale().coordinateToLogical(x);if(l==null)return null;var from=Math.max(0,Math.ceil(n-P.visible-0.5));return Math.max(from,Math.min(n-1,Math.round(l)))}
function hide(){['band','l0','l1','d0','d1'].forEach(function(id){$(id).style.display='none'})}
function put(id,x,y,col){var s=$(id).style;s.display='block';s.left=x+'px';if(y!=null){s.top=y+'px';s.borderColor=P.c.ring;s.background=col}else{s.background=col;s.height=(el.clientHeight-28)+'px'}}
function xOf(t){var r=el.getBoundingClientRect();return t.clientX-r.left}
function point(t){var i=idx(xOf(t));if(i==null)return;hide();chart.setCrosshairPosition(closes[i],i+1,main);post({at:i})}
function range(a,b){
  var i=idx(Math.min(xOf(a),xOf(b))),j=idx(Math.max(xOf(a),xOf(b)));if(i==null||j==null)return;
  chart.clearCrosshairPosition();
  var ts=chart.timeScale(),x0=ts.logicalToCoordinate(i),x1=ts.logicalToCoordinate(j),rise=closes[j]>=closes[i],col=rise?P.c.up:P.c.down;
  var bs=$('band').style;bs.display='block';bs.left=x0+'px';bs.width=Math.max(1,x1-x0)+'px';bs.height=(el.clientHeight-28)+'px';bs.background=rise?P.c.upBand:P.c.downBand;
  put('l0',x0,null,col);put('l1',x1,null,col);
  put('d0',x0,main.priceToCoordinate(closes[i]),col);put('d1',x1,main.priceToCoordinate(closes[j]),col);
  post({from:i,at:j});
}
function end(){if(chart)chart.clearCrosshairPosition();hide();post({})}
function touch(e){
  if(!chart)return;
  if(e.touches.length>=2){e.preventDefault();range(e.touches[0],e.touches[1])}
  else if(e.touches.length===1){if(e.type==='touchmove')e.preventDefault();point(e.touches[0])}
  else end();
}
['touchstart','touchmove','touchend','touchcancel'].forEach(function(t){el.addEventListener(t,touch,{passive:false})});
})();`;
