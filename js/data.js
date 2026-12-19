// 駅・路線・コメント・終電データ
// 駅・路線・コメント・終電データ

var STATIONS=[
{id:"omiya",name:"大宮",x:74,y:12,small:1},{id:"ueno",name:"上野",x:66,y:30},{id:"ikebukuro",name:"池袋",x:34,y:30},
{id:"tachikawa",name:"立川",x:10,y:48,small:1},{id:"shinjuku",name:"新宿",x:34,y:52},
{id:"tokyo",name:"東京",x:66,y:54},{id:"chiba",name:"千葉",x:90,y:50,small:1},{id:"shibuya",name:"渋谷",x:34,y:72},
{id:"shinagawa",name:"品川",x:56,y:76},{id:"yokohama",name:"横浜",x:26,y:88,small:1}];
var DEST={
shinjuku:[{name:"高尾",dist:45,first:"4:45",comment:"山の手前です。"},{name:"高尾山口",dist:53,first:"4:50",comment:"終点です。目の前が山です。"},{name:"大月",dist:77,first:"5:00",comment:"山梨県です。"}],
yokohama:[{name:"三崎口",dist:55,first:"4:55",comment:"半島の先端です。"},{name:"小田原",dist:65,first:"4:40",comment:"海の近くです。"},{name:"熱海",dist:80,first:"4:30",comment:"静岡県です。"}],
tokyo:[{name:"成田空港",dist:70,first:"5:00",comment:"空港ですが、乗る飛行機はありません。"},{name:"熱海",dist:105,first:"4:30",comment:"静岡県です。"},{name:"宇都宮",dist:110,first:"4:40",comment:"栃木県です。"}],
omiya:[{name:"小金井",dist:55,first:"4:50",comment:"栃木県です。"},{name:"高崎",dist:75,first:"4:35",comment:"群馬県です。"},{name:"宇都宮",dist:80,first:"4:40",comment:"栃木県です。"}],
chiba:[{name:"成田空港",dist:45,first:"5:00",comment:"空港ですが、乗る飛行機はありません。"},{name:"館山",dist:85,first:"5:10",comment:"半島の南端です。"},{name:"銚子",dist:85,first:"5:00",comment:"千葉県の東の端です。"}],
tachikawa:[{name:"高尾",dist:20,first:"4:45",comment:"山の手前です。"},{name:"大月",dist:55,first:"5:00",comment:"山梨県です。"},{name:"甲府",dist:90,first:"5:15",comment:"山梨県の中心です。"}],
ikebukuro:[{name:"飯能",dist:45,first:"4:50",comment:"埼玉県です。"},{name:"寄居",dist:70,first:"5:05",comment:"埼玉県の奥です。"},{name:"西武秩父",dist:75,first:"5:10",comment:"山の中です。"}],
shibuya:[{name:"元町・中華街",dist:35,first:"4:55",comment:"横浜の先です。"},{name:"中央林間",dist:35,first:"4:50",comment:"神奈川県です。"},{name:"湘南台",dist:45,first:"4:55",comment:"神奈川県です。"}],
shinagawa:[{name:"久里浜",dist:55,first:"4:55",comment:"半島です。"},{name:"三崎口",dist:65,first:"4:55",comment:"半島の先端です。"},{name:"熱海",dist:90,first:"4:30",comment:"静岡県です。"}],
ueno:[{name:"成田空港",dist:65,first:"5:00",comment:"空港ですが、乗る飛行機はありません。"},{name:"高崎",dist:105,first:"4:35",comment:"群馬県です。"},{name:"宇都宮",dist:110,first:"4:40",comment:"栃木県です。"}],
kichijoji:[{name:"高尾",dist:35,first:"4:45",comment:"山の手前です。"},{name:"高尾山口",dist:43,first:"4:50",comment:"終点です。目の前が山です。"},{name:"大月",dist:67,first:"5:00",comment:"山梨県です。"}]};
var LINES={"高尾":"中央線","高尾山口":"京王線","大月":"中央線","甲府":"中央線","三崎口":"京急線","小田原":"東海道線","熱海":"東海道線","成田空港":"成田線","宇都宮":"宇都宮線","小金井":"宇都宮線","高崎":"高崎線","館山":"内房線","銚子":"総武線","飯能":"西武池袋線","寄居":"東武東上線","西武秩父":"西武池袋線","元町・中華街":"みなとみらい線","中央林間":"東急田園都市線","湘南台":"相鉄線","久里浜":"横須賀線"};
var DESPAIR_EXTRA=["駅前は静かです。","自販機だけが明るいです。","タクシーは見当たりません。","風が冷たいです。","コンビニの看板が遠くに見えます。"];
var SAFE_EXTRA=["まだ帰れます。","折り返せば間に合います。","ここで気づいてよかったです。","終電に乗れます。"];
var LAST_RETURN={"高尾":"23:44","高尾山口":"23:54","大月":"22:21","甲府":"21:39","三崎口":"23:13","小田原":"23:48","熱海":"23:04","宇都宮":"22:23","小金井":"22:52","高崎":"23:09","館山":"21:24","銚子":"21:17","飯能":"0:14","寄居":"22:40","西武秩父":"22:14","元町・中華街":"23:38","中央林間":"0:12","湘南台":"23:58","久里浜":"23:30","京急久里浜":"23:30"};
var DESPAIR_BY_PLACE={
"高尾":["山の手前です。","駅前は暗いです。","登山客はいません。"],
"高尾山口":["終点です。目の前が山です。","ケーブルカーは終わっています。","山の音がします。"],
"大月":["山梨県です。","富士山は見えません。","駅前は静かです。"],
"甲府":["山梨県です。","ワインの店は閉まっています。","盆地の夜です。"],
"三崎口":["半島の先端です。","マグロの店は閉まっています。","海の匂いがします。"],
"小田原":["海の近くです。","城は見えません。","かまぼこの店は閉まっています。"],
"熱海":["静岡県です。","温泉は入れません。","海が暗いです。"],
"成田空港":["空港ですが、乗る飛行機はありません。","ターミナルは静かです。","飛行機の音が遠いです。"],
"宇都宮":["栃木県です。","餃子の店は閉まっています。","駅前は広いです。"],
"小金井":["栃木県です。","何もありません。","風が強いです。"],
"高崎":["群馬県です。","だるまは見えません。","駅前は静かです。"],
"館山":["半島の南端です。","海が近いです。","南国ではありません。"],
"銚子":["千葉県の東端です。","灯台は見えません。","海風が冷たいです。"],
"飯能":["埼玉県です。","山が近いです。","ムーミンはいません。"],
"寄居":["埼玉県の奥です。","川の音がします。","何もありません。"],
"西武秩父":["山の中です。","温泉は終わっています。","秩父の夜です。"],
"元町・中華街":["中華街は閉まっています。","港の夜です。","肉まんは買えません。"],
"中央林間":["神奈川県です。","林はありません。","駅前は静かです。"],
"湘南台":["湘南ではありません。","海は遠いです。","駅前は暗いです。"],
"久里浜":["半島です。","フェリーは終わっています。","海の匂いがします。"],
"京急久里浜":["半島です。","フェリーは終わっています。","海の匂いがします。"]};
var DEADLINE=[240,210,180,150,120];
var POSES=[
{lean:0,arm:0,cheek:0.10,tie:0,zCount:1,zSize:14,zColor:"#888888"},
{lean:-4,arm:10,cheek:0.30,tie:-6,zCount:3,zSize:20,zColor:"#D8E8D0"},
{lean:-8,arm:22,cheek:0.50,tie:-14,zCount:6,zSize:28,zColor:"#D8E8D0"},
{lean:-13,arm:36,cheek:0.75,tie:-24,zCount:10,zSize:36,zColor:"#E8D44D"},
{lean:-18,arm:52,cheek:1.00,tie:-36,zCount:15,zSize:44,zColor:"#E03A2F"}];

var ROUTES={
shinjuku:[{line:"中央線",dx:-24,dy:-4,dests:[{name:"立川",dist:27,first:"4:40",comment:"まだ都内です。"},{name:"八王子",dist:40,first:"4:45",comment:"まだ都内です。"},{name:"高尾山口",line:"京王線",dist:53,first:"4:50",comment:"終点です。目の前が山です。"},{name:"相模大野",line:"小田急線",dist:60,first:"4:50",comment:"神奈川県です。"},{name:"小田原",line:"小田急線",dist:80,first:"4:40",comment:"海の近くです。"}]}],
ikebukuro:[{line:"西武池袋線",dx:-14,dy:2,dests:[{name:"所沢",dist:25,first:"4:45",comment:"埼玉県です。"},{name:"狭山ヶ丘",dist:35,first:"4:50",comment:"埼玉県です。"},{name:"飯能",dist:45,first:"4:50",comment:"埼玉県です。"},{name:"芦ヶ久保",dist:65,first:"5:05",comment:"山の中です。"},{name:"西武秩父",dist:75,first:"5:10",comment:"山の中です。"}]},
{line:"東武東上線",dx:-11,dy:-9,dests:[{name:"川越",dist:30,first:"4:50",comment:"埼玉県です。"},{name:"坂戸",dist:45,first:"4:55",comment:"埼玉県です。"},{name:"小川町",dist:60,first:"5:00",comment:"埼玉県の奥です。"},{name:"男衾",dist:65,first:"5:05",comment:"埼玉県の奥です。"},{name:"寄居",dist:70,first:"5:05",comment:"埼玉県の奥です。"}]},
{line:"埼京線",dx:-2,dy:-14,dests:[{name:"戸田公園",dist:15,first:"4:40",comment:"埼玉県です。"},{name:"大宮",dist:25,first:"4:35",comment:"埼玉県です。"},{name:"川越",line:"川越線",dist:40,first:"4:50",comment:"埼玉県です。"},{name:"武蔵高萩",line:"川越線",dist:48,first:"4:55",comment:"埼玉県です。"},{name:"高麗川",line:"川越線",dist:55,first:"5:00",comment:"埼玉県です。"}]}],
shibuya:[{line:"東急東横線",dx:-8,dy:16,dests:[{name:"武蔵小杉",dist:15,first:"4:40",comment:"神奈川県です。"},{name:"横浜",dist:25,first:"4:40",comment:"神奈川県です。"},{name:"中央林間",line:"東急田園都市線",dist:35,first:"4:50",comment:"神奈川県です。"},{name:"元町・中華街",line:"みなとみらい線",dist:38,first:"4:55",comment:"横浜の先です。"},{name:"湘南台",line:"相鉄線",dist:45,first:"4:55",comment:"神奈川県です。"}]}],
shinagawa:[{line:"京急線",dx:-10,dy:10,dests:[{name:"羽田空港",line:"京急空港線",dist:15,first:"5:00",comment:"空港ですが、乗る飛行機はありません。"},{name:"横浜",line:"京急本線",dist:20,first:"4:40",comment:"神奈川県です。"},{name:"金沢文庫",line:"京急本線",dist:40,first:"4:50",comment:"神奈川県です。"},{name:"京急久里浜",line:"京急久里浜線",dist:55,first:"4:55",comment:"半島です。"},{name:"三崎口",line:"京急久里浜線",dist:65,first:"4:55",comment:"半島の先端です。"}]}],
tokyo:[{line:"中央線",dx:-14,dy:-3,dests:[{name:"立川",dist:35,first:"4:40",comment:"まだ都内です。"},{name:"八王子",dist:48,first:"4:45",comment:"まだ都内です。"},{name:"高尾",dist:53,first:"4:45",comment:"山の手前です。"},{name:"四方津",dist:70,first:"4:55",comment:"山の中です。"},{name:"大月",dist:85,first:"5:00",comment:"山梨県です。"}]},
{line:"総武線",dx:24,dy:-4,dests:[{name:"千葉",dist:40,first:"4:40",comment:"千葉県です。"},{name:"佐倉",dist:55,first:"4:50",comment:"千葉県です。"},{name:"成田",line:"成田線",dist:65,first:"4:55",comment:"千葉県です。"},{name:"成田空港",line:"成田線",dist:70,first:"5:00",comment:"空港ですが、乗る飛行機はありません。"},{name:"銚子",dist:110,first:"5:00",comment:"千葉県の東の端です。"}]},
{line:"東海道線",dx:-5,dy:11,dests:[{name:"横浜",dist:30,first:"4:40",comment:"神奈川県です。"},{name:"大船",dist:50,first:"4:40",comment:"神奈川県です。"},{name:"平塚",dist:65,first:"4:40",comment:"海の近くです。"},{name:"小田原",dist:85,first:"4:40",comment:"海の近くです。"},{name:"熱海",dist:105,first:"4:30",comment:"静岡県です。"}]}],
ueno:[{line:"宇都宮線",dx:-3,dy:-14,dests:[{name:"大宮",dist:25,first:"4:35",comment:"埼玉県です。"},{name:"熊谷",line:"高崎線",dist:65,first:"4:40",comment:"埼玉県です。"},{name:"小山",dist:80,first:"4:40",comment:"栃木県です。"},{name:"高崎",line:"高崎線",dist:105,first:"4:35",comment:"群馬県です。"},{name:"宇都宮",dist:110,first:"4:40",comment:"栃木県です。"}]},
{line:"常磐線",dx:13,dy:-3,dests:[{name:"柏",dist:30,first:"4:40",comment:"千葉県です。"},{name:"取手",dist:40,first:"4:45",comment:"茨城県です。"},{name:"土浦",dist:65,first:"4:55",comment:"茨城県です。"},{name:"水戸",dist:100,first:"5:00",comment:"茨城県です。"},{name:"勝田",dist:110,first:"5:05",comment:"茨城県です。"}]}]};
// 描画・更新・イベント
