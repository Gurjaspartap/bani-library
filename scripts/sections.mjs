// Recording ID -> first zero-based line in the corresponding digital selection.
// Keep shared recordings on the same clock and split only at section boundaries.
const ram=[0,1460,2270];
const krishna=[0,256,1093,1847,1930,3789,3988,4499,5880,8337,9068,10275];
export const sections={
 "akal-ustat":[5,0,586],
 "bachittar-natak":[7,0,908],
 "chandi-charitar-i":[9,0,416],
 "chandi-charitar-ii":[11,0,512],
 "chandi-di-vaar":[13,0],
 "gian-prabodh":[14,0,724],
 "chaubis-avtar":[16,0,...ram.map(n=>1803+n),...krishna.map(n=>5509+n),16175,16208,16242,16745,18611],
 "ram-avtar":[17,...ram],
 "krishna-avtar":[20,...krishna],
 "brahma-avtar":[37,0,172,198,214,225,235,312,595,650,673,725,789,965,1409,1428],
 "rudra-avtar":[52,0,2104,3331],
 "shabad-hazare-patshahi-10":[55,0],
 "33-savaiye":[56,0],
 "khalsa-mahima":[57,0],
 "shastar-naam-mala":[58,0,61,185,526],
 "charitropakhyan":[62,0,1282,3114,4856,6965,8579,10339,12285,14702,16561,18593,20090,22073,23935,25486,27310,28822,30303],
 "benti-chaupai":[79,0],
 "zafarnama":[80,0,28],
 "hikayats":[82,0,132,247,530,633,720,819,914,1003,1362,1483],
 "tav-prasad-savaiye":[0,0]
};
