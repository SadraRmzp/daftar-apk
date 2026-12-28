/* سرزمین: همه‌چیز از دفتر و تقویم حساب می‌شود. فقط سهمِ هر روز، «خرجی نداشتم»، تولد و بناهای دیده‌شده ذخیره می‌شود. */
"use strict";
const STAGES=[['چاه آب',1],['کشتزار',2],['روستا',3],['آتشکده',3],['باغ پردیس',3],['بازار',4],['دیوار و دروازه',4],['صُفّهٔ سنگی',4],['تالار ستون‌ها',5],['کاخ آپادانا',5],['شیرهای نگهبان',5],['برج شاهنشاهی',6]];
const TITLES=[[0,'کدخدای بی‌ده'],[1,'کدخدا'],[3,'دهخدا'],[5,'فرماندار'],[7,'ساتراپ'],[9,'شاه'],[12,'شاهنشاه']];
const FESTIVALS={nowruz:['نوروز','۱ تا ۴ فروردین','درخت‌ها شکوفه می‌دهند','نوروزت مبارک، سرورم! عیدی من کو؟ دو هزار و پانصد سال است منتظرم.'],
  sizdah:['سیزده‌بدر','۱۳ فروردین','مردم بیرون دیوار سبزه گره می‌زنند','سیزده‌بدر است. من سبزه گره زدم: امسال سرورم کمتر اسنپ‌فود بگیرد.'],
  tirgan:['تیرگان','۱۳ تیر','مردم به هم آب می‌پاشند','تیرگان است! یکی روی طومارم آب ریخت. حسابِ سه ماه پاک شد. شوخی کردم.'],
  mehrgan:['مهرگان','۱۶ مهر','جشن برداشت محصول','مهرگان مبارک. انبار را نگاه کن؛ اگر خالی است، به من نگاه نکن.'],
  suri:['چهارشنبه‌سوری','شبِ آخرین چهارشنبهٔ سال','از روی آتش می‌پرند','از روی آتش بپر، نه از روی سهمِ امروزت.'],
  yalda:['یلدا','۳۰ آذر','شب بلند، انار و قصه','یلداست. انار دانه کرده‌ام. قصهٔ امشب: «مردی که فقط یک قهوه خرید». ترسناک است.'],
  sadeh:['سده','۱۰ بهمن','آتش بزرگ وسط سرزمین','سده است و آتش بزرگ. زمستان دارد می‌رود؛ حقوقت هم.']};
const RANDOMS={rain:['باران','کشتزار سیراب می‌شود','باران آمد! رعیت خوشحال، طومارِ من خیس.'],
  cat:['گربهٔ تاج‌دزد','گربه‌ای کلاه دبیر را می‌برد','سرورم! گربه کلاهم را برد. این را در خرجِ «متفرقه» بنویسیم؟'],
  baby:['تولد در روستا','رعیتِ تازه','در روستا بچه‌ای به دنیا آمد. اسمش را گذاشتند «پس‌انداز». امیدوارم زیاد بزرگ شود.'],
  trade:['کاروان رهگذر','اسب‌ها از کنار شهر می‌گذرند','کاروانی آمده. فقط نگاه کن، دست در جیب نکن.'],
  stars:['شب شهاب‌باران','ستاره‌ها می‌ریزند','امشب شهاب می‌بارد. آرزو کن... نه، گوشیِ تازه آرزو نیست.']};
const SHOT='daftar-city-shot';
/* غنیمت‌های صندوق: [کلید، نام] */
const PRIZES=[['peacock','طاووسِ باغ'],['elephant','فیلِ جنگی'],['goldtree','درختِ زرین'],['fountain','فوارهٔ مرمر'],['horse','اسبِ سپیدِ شاهی'],['winged','گاوِ بالدار'],['kites','بادبادک‌های رنگی'],['pavilion','خیمهٔ ابریشمی'],['comet','ستارهٔ دنباله‌دار']];
/* فرمان‌ها: چالشِ هفت‌روزه‌ای که رعیت پیشنهاد می‌کند */
const QCATS=[['کافه و رستوران','آهنگر','سپر',.5],['تفریح','نقاش','پرده',.5],['پوشاک','خیاط','ردا',.5],['حمل‌ونقل','درشکه‌چی','ارابه',.75],['خوراک','نانوا','تنور',.75]];
const spentIn=(cat,from,to)=>sum(state.tx.filter(t=>t.type==='out'&&t.cat===cat&&t.date>=from&&t.date<=to).map(t=>t.amount));
function offerQuest(canSpend){const now=today(),L=[];
  for(const[cat,,,k]of QCATS){const s=spentIn(cat,dayAfter(now,-28),dayAfter(now,-1));const limit=Math.round(s/4*k/10000)*10000;if(limit>0)L.push({kind:'cap',cat,limit,start:now})}
  if(canSpend)L.push({kind:'within',cat:'',limit:5,start:now});L.push({kind:'record',cat:'',limit:5,start:now});
  return L[hashOf(now)%L.length]}
function questInfo(q,verdict,zero){const now=today(),end=dayAfter(q.start,6);let have=0,status='active',doneOn=end;
  if(q.kind==='cap'){have=spentIn(q.cat,q.start,end);status=have>q.limit?'lost':now>end?'won':'active'}
  else{for(let d=q.start;d<=end&&d<=now;d=dayAfter(d)){const ok=q.kind==='within'?verdict[d]:d<now&&(zero[d]||state.tx.some(t=>t.date===d))||d===now&&state.tx.some(t=>t.date===d);
      if(ok&&++have===q.limit)doneOn=d}
    status=have>=q.limit?'won':now>end?'lost':'active'}
  const who=q.kind==='cap'?QCATS.find(c=>c[0]===q.cat):null;
  return{...q,end,doneOn,have,status,reward:q.kind==='within'?3:2,
    name:who?`${who[1]}: «${q.cat}» این هفته حداکثر ${num(q.limit)} تومان؛ در عوض برایت ${who[2]} می‌سازم.`:q.kind==='within'?'سردار: از این هفت روز، پنج روز در سهمت بمان تا سپاه روحیه بگیرد.':'کاتبِ شهر: از این هفت روز، پنج روزش را ثبت کن (یا بگو خرجی نداشتی).',
    left:daysTo(end)+1}}
const dayAfter=(d,n=1)=>{const x=fromIso(d);x.setDate(x.getDate()+n);return iso(x)};
const hasMoney=()=>state.tx.length>0||state.accounts.some(a=>a.opening);
const newCity=()=>({start:today(),per:{},zero:{},seen:0,bday:'',quests:[],skip:'',opened:0});
const hashOf=s=>[...s].reduce((x,c)=>(x*31+c.charCodeAt(0))>>>0,7);
function flexSpent(){const use=new Set(state.accounts.filter(a=>!a.save).map(a=>a.id)),linked=new Set([...state.loans.flatMap(l=>Object.values(l.paid)),...state.plans.flatMap(p=>Object.values(p.done))]),r={};
  for(const t of state.tx)if(t.type==='out'&&use.has(t.acc)&&!linked.has(t.id)&&t.cat!=='خانه و اجاره'&&t.cat!=='قسط وام')r[t.date]=(r[t.date]||0)+t.amount;return r}
function festivalOf(date,hour){const j=jal(date),k=j.m+'-'+j.d;
  if(j.m===1&&j.d<=4)return'nowruz';
  if(k==='1-13')return'sizdah';if(k==='4-13')return'tirgan';if(k==='7-16')return'mehrgan';if(k==='9-30')return'yalda';if(k==='11-10')return'sadeh';
  /* شبِ چهارشنبهٔ آخر سال یعنی عصر سه‌شنبه */
  if(j.m===12&&fromIso(date).getDay()===2&&jal(dayAfter(date,7)).m!==12&&hour>=16)return'suri';
  return''}
const seasonOf=m=>m<=3?'spring':m<=6?'summer':m<=9?'autumn':'winter';
function randomOf(date){const h=hashOf(date);return h%100<40?Object.keys(RANDOMS)[(h>>>8)%5]:''}
function priceJump(){for(const[k,n]of[['price_dollar_rl','دلار'],['geram18','طلا'],['USDT','تتر']]){const x=prices.p[k];if(x&&x.c>=3&&Date.now()-prices.at<864e5)return n}return''}

function cityData(){const now=today(),j=jal(now),hour=new Date().getHours(),own=ready&&!demo,a=allowance(),canSpend=hasMoney()&&state.accounts.some(x=>!x.save);
  let c=own?state.city:null;
  if(own&&hasMoney()){let dirty=false;if(!c){c=state.city=newCity();dirty=true}
    if(canSpend&&c.per[now]!==a.per){c.per[now]=a.per;dirty=true}if(dirty)save()}
  c=c||newCity();
  const spent=flexSpent(),dates=new Set(state.tx.map(t=>t.date)),verdict={};let per,good=0;
  for(let d=c.start,i=0;d<now&&i<1500;d=dayAfter(d),i++){if(d in c.per)per=c.per[d];if(per===undefined||!(dates.has(d)||c.zero[d]))continue;
    verdict[d]=(spent[d]||0)<=per;if(verdict[d])good++}
  const byId=new Map(state.tx.map(t=>[t.id,t])),finished=[],pays=[];
  for(const l of state.loans){const mine=Object.values(l.paid).map(id=>byId.get(id)).filter(t=>t&&t.date>=c.start);mine.forEach(t=>pays.push({date:t.date,name:l.name}));
    if(mine.length&&!loanInfo(l).next)finished.push({name:l.name,date:mine.map(t=>t.date).sort().pop()})}
  const quests=(c.quests||[]).map(q=>questInfo(q,verdict,c.zero)),won=quests.filter(q=>q.status==='won');
  const gains=[...Object.entries(verdict).filter(v=>v[1]).map(v=>[v[0],1]),...pays.map(p=>[p.date,2]),...finished.map(f=>[f.date,4]),...won.map(q=>[q.doneOn,q.reward])].sort((a,b)=>a[0].localeCompare(b[0]));
  let stones=0,built=0,have=0;const history=[];
  for(const[date,n]of gains){stones+=n;have+=n;while(built<STAGES.length&&have>=STAGES[built][1]){have-=STAGES[built][1];history.push({name:STAGES[built++][0],date})}}
  const last=quests[quests.length-1],quest=last&&last.status==='active'?last:null,result=last&&!quest&&daysTo(last.status==='won'?last.doneOn:last.end)>=-3?last:null;
  const offer=own&&hasMoney()&&!quest&&!(c.skip&&daysTo(c.skip)>-7)&&!(last&&daysTo(last.start)>-1)?offerQuest(canSpend):null;
  const earned=own&&hasMoney()?Math.min(PRIZES.length,1+Math.floor(good/7)+won.length+finished.length):0,opened=Math.min(c.opened||0,PRIZES.length);
  const order=PRIZES.map(p=>p[0]).sort((a,b)=>hashOf(c.start+a)-hashOf(c.start+b)),prizes=order.slice(0,opened),chests=Math.max(0,earned-opened);
  const y=dayAfter(now,-1),yy=dayAfter(now,-2),over=canSpend&&a.spent>a.per;
  let streak=0;for(let d=y;verdict[d];d=dayAfter(d,-1))streak++;
  let badRun=over?1:0;for(let d=y;verdict[d]===false;d=dayAfter(d,-1))badRun++;
  const due=upcoming(3).filter(x=>x.kind==='out'),overdue=due.filter(x=>x.date<now),soon=due.filter(x=>x.date>=now);
  const saved=sum(state.accounts.filter(x=>x.save).map(x=>balances()[x.id])),treasure=saved>0?Math.min(8,1+Math.floor(Math.log2(saved/1e6+1))):0;
  /* دیو تنها با یک روزِ بد؛ از دو روز پشت هم لشکر می‌آورد */
  let demon=0;if(over){const k=(a.spent-a.per)/Math.max(a.per,1);demon=!a.per?2:k<.5?1:k<1.5?2:3}else if(badRun)demon=1;
  const army=badRun>=2?Math.min(5,badRun):0,creditors=Math.min(4,overdue.length),dragon=built>0?priceJump():'',bandits=built>0&&canSpend&&j.d>=25&&(a.pool<=0||a.cash<a.due);
  const attack=army*2+creditors*2+(dragon?3:0)+(bandits?3:0),defense=(built>=7?4:Math.floor(built/3))+Math.min(4,pays.length)+Math.min(4,treasure)+Math.min(4,streak)+Math.min(3,won.length);
  const battle=attack?(defense>=attack?'won':'hurt'):'';
  const salary=state.tx.some(t=>t.date===now&&t.type==='in'&&t.cat==='حقوق');
  const bd=c.bday===j.m+'-'+j.d;
  return{own,start:c.start,stones,good,built,have,need:STAGES[built]?.[1]||0,next:STAGES[built]?.[0]||'',title:TITLES.filter(t=>built>=t[0]).pop()[1],pop:built?12+built*40+good*7:1,
    demon,army,creditors,dragon,bandits,attack,defense,battle,famine:badRun>=3&&treasure<2,over,fled:!demon&&verdict[y]===true&&verdict[yy]===false,
    good1:verdict[y]===true,bad1:verdict[y]===false,streak,badRun,overdue,soon,guards:Math.min(8,pays.length),finished:finished.slice(0,5).map(f=>f.name),
    ambassador:finished.some(f=>daysTo(f.date)>=-7),wizard:j.d>=25&&built>0,caravan:salary,birthday:bd,festival:festivalOf(now,hour),season:seasonOf(j.m),random:randomOf(now),
    history,quest,offer:offer&&questInfo(offer,verdict,c.zero),result,prizes,chests,order,questsWon:won.length,
    treasure,saved,ask:own&&y>=c.start&&Object.keys(c.per).some(k=>k<=y)&&!dates.has(y)&&!c.zero[y],a,canSpend,seen:c.seen||0,verdict,pays,finishedAll:finished}}

/* حرف‌های دبیر */
function dabirLines(d){const h=hashOf(today()),pick=l=>l[h%l.length],L=[],add=(t,act)=>L.push({t,act});
  if(!d.own)return[{t:'سرورم، این است امپراتوریِ شما: یک چادر پاره و مقداری باد. فعلاً مگس‌ها رعیت‌اند. اولین خرج یا واریزت را ثبت کن تا تاریخ شروع شود.',act:[['ثبت می‌کنم','quick']]}];
  if(d.ask)add('سرورم، دیروز هیچ ننوشتی. یا زاهد شده‌ای، یا یادت رفته. کدام؟',[['خرجی نداشتم','zero'],['یادم رفت، ثبت می‌کنم','quick']]);
  if(d.chests)add(`سرورم، ${d.chests>1?num(d.chests)+' صندوق گنج':'یک صندوق گنج'} کنارِ من است. من باز نکردم. فقط کمی تکانش دادم.`,[['باز کن','chest']]);
  if(d.offer)add(`فرمانی لازم است. ${d.offer.name} جایزه: ${num(d.offer.reward)} سنگ و یک صندوق.`,[['قبول می‌کنم','accept'],['این هفته نه','decline']]);
  if(d.result)add(d.result.status==='won'?`فرمان انجام شد! ${num(d.result.reward)} سنگ و یک صندوق رسید. رعیت دارند برایت کف می‌زنند، بلند.`:'فرمانِ این بار نشد. رعیت گفتند «اشکالی ندارد»، با همان لحنی که یعنی دارد.');
  if(d.quest)add(`فرمانِ جاری: ${d.quest.name} ${d.quest.kind==='cap'?`تا حالا ${num(d.quest.have)} خرج شده`:`${num(d.quest.have)} از ${num(d.quest.limit)}`} · ${num(d.quest.left)} روز مانده.`);
  if(d.army)add(`خبر بد: دیو ولخرجی با لشکرش آمده! ${num(d.badRun)} روز پشت هم از سهم گذشتی و او هر روز سرباز گرفت.`);
  else if(d.over)add(pick(['دیو ولخرجی بوی کارتت را شنیده و پشت دروازه است! امروز دیگر دست در جیب نکن.','از سهمت گذشتی. دیو دارد برای خودش چای می‌ریزد. پررویش نکن!','من چیزی نمی‌گویم... فقط آن شاخ‌دار مهمانِ خرجِ امروزت است.'])+` (${num(d.a.spent-d.a.per)} تومان بیشتر)`);
  else if(d.bad1)add('دیو از دیروز اینجا جا خوش کرده. امروز در سهمت بمانی، فردا با لنگه‌کفش بیرونش می‌کنم.');
  if(d.creditors)add(`سپاه طلبکاران پشت دیوار اردو زده: «${d.overdue[0].title}» عقب افتاده. قسط را بده تا چادرشان را جمع کنند.`);
  if(d.dragon)add(`اژدهای گرانی بالای شهر می‌چرخد! ${d.dragon} امروز پریده. خریدِ هیجانی ممنوع.`);
  if(d.bandits)add('آخر ماه است و راهزنان بوی جیبِ خالی را شنیده‌اند. کاروان‌ها را محکم بچسب.');
  if(d.battle==='won')add(`سپاهِ ما قوی‌تر بود (دفاع ${num(d.defense)} در برابر ${num(d.attack)}). دشمن را عقب راندیم. من هم یک سنگ پرت کردم.`);
  if(d.battle==='hurt')add(`دفاع ${num(d.defense)} است و دشمن ${num(d.attack)}. دیوار ترک برداشت. نترس، با چند روز خوب و قسطِ سر وقت تعمیرش می‌کنیم.`);
  if(d.famine)add('کشتزار زرد شده و رعیت غر می‌زند. انبار (پس‌انداز) هم خالی است. چند روز کم‌خرج، باران می‌آورد.');
  if(d.built>d.seen&&d.built)add(`مژده! ${d.built-d.seen>1?num(d.built-d.seen)+' بنای تازه ساخته شد':'«'+STAGES[d.built-1][0]+'» ساخته شد'}. حالا لقبت «${d.title}» است.`);
  if(d.fled)add('دیدی؟ دیو دُمش را گذاشت روی کولش و رفت. گفت «این یکی خرج‌بده نیست».');
  else if(d.good1&&!d.army)add(d.streak>2?`${num(d.streak)} روز پشت هم در سهمت ماندی! دیو دنبال مشتریِ دیگر می‌گردد.`:pick(['دیروز در سهمت ماندی. یک سنگ گذاشتم؛ کمرم گرفت ولی ارزشش را داشت.','دیروز آبرومند بود. سنگ امروز هم روی دیوار رفت.']));
  if(d.birthday)add('تولدت مبارک، سرورم! شهر چراغان است. هدیه‌ام: امروز غر نمی‌زنم. تقریباً.');
  if(d.festival)add(FESTIVALS[d.festival][3]);
  if(d.ambassador)add('سفیرِ همسایه با هدیه آمده: «شنیدیم سرورتان وامی را تمام کرده. باور نکردیم، آمدیم ببینیم.»');
  if(d.caravan)add('کاروانِ حقوق رسید! اسب‌ها خسته‌اند، سکه‌ها نو. تا ظهر خرجشان نکن.');
  if(d.wizard)add('آن شنل‌بنفش جادوگرِ تخفیف است. می‌گوید «۵۰ درصد!». بپرس: اگر تخفیف نبود، می‌خریدی؟');
  if(d.soon.length)add(`یادت نرود: «${d.soon[0].title}» ${dueText(d.soon[0].date)}. پولش را خرج کباب نکنی!`);
  if(d.random&&d.built)add(RANDOMS[d.random][2]);
  if(d.canSpend&&!d.over)add(d.a.left>0?`امروز تا ${num(d.a.left)} تومان جا داری. «جا داری» یعنی مجازی، نه مجبور!`:'سهم امروزت ته کشیده. امروز با هوا و لبخند سر کن.');
  add(d.next?`تا «${d.next}» ${num(d.need-d.have)} سنگ مانده. روزِ خوب یک سنگ، قسطِ پرداخت‌شده دو سنگ.`:'امپراتوری‌ات کامل است! من دیگر کاری ندارم جز اینکه به تو افتخار کنم. عجیب است، نه؟');
  add(pick(['راستی، آن «فقط یک قهوه»ها را هم می‌نویسم. همه‌شان را.','کوروش هم اگر هر روز اسنپ می‌گرفت، پاسارگاد نصفه می‌ماند.','من دو هزار و پانصد سال است حقوقم اضافه نشده. قدرِ مالِ خودت را بدان.']));
  return L}

/* تاریخ‌نامه: ده رویداد آخر */
function chronicle(d){const E=[];
  for(const[date,ok]of Object.entries(d.verdict))E.push({date,t:ok?['سرورم در سهم ماند. ملت هورا کشیدند.','روزی آرام. یک سنگ بر دیوار.','خرج به‌اندازه. دبیر از حال رفت.'][hashOf(date)%3]:['سرورم از سهم گذشت. دیو کف زد.','خزانه آه کشید.','ولخرجیِ شاهانه. ملت در سوگ.'][hashOf(date)%3]});
  d.pays.forEach(p=>E.push({date:p.date,t:`قسط «${p.name}» پرداخت شد. یک نگهبان به سپاه پیوست.`}));
  d.history.forEach(h=>E.push({date:h.date,t:`«${h.name}» ساخته شد.`}));
  d.finishedAll.forEach(f=>E.push({date:f.date,t:`وام «${f.name}» تمام شد! تندیسی زرین برپا کردند.`}));
  E.push({date:d.start,t:'آغاز تاریخ: یک برهوت، یک چادر و یک دبیرِ بی‌حقوق.'});
  return E.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10)}
/* کتیبهٔ ماه: ماهِ جاری تا امروز. متنِ اشتراک‌گذاری مبلغ ندارد. */
function inscription(d){const j=jal(today()),mine=Object.entries(d.verdict).filter(([k])=>{const x=jal(k);return x.y===j.y&&x.m===j.m}),ok=mine.filter(x=>x[1]).length,bad=mine.length-ok;
  const word=!mine.length?'هنوز چیزی برای تراشیدن روی سنگ نیست.':ok>=bad*4?'فرمانروایی دانا؛ دیوان از بیکاری خوابشان برد.':ok>=bad?'فرمانروایی میانه‌رو؛ دیو گاهی سر زد و برگشت.':'فرمانروایی دست‌ودل‌باز؛ دیو برای خودش خانه خرید.';
  const top=Object.entries(monthData(j.y,j.m).cats).sort((a,b)=>b[1]-a[1])[0]?.[0];
  return{head:`کتیبهٔ ${MONTHS[j.m-1]} ${plain(j.y)}`,lines:[`لقب: ${d.title}`,`بناها: ${num(d.built)} از ${num(STAGES.length)}`,`روزهای خوب: ${num(ok)} · روزهای دیو: ${num(bad)}`,...(top?[`بیشترین خرج: ${top}`]:[]),word]}}
async function shareStone(){const k=inscription(cityData()),text=`🏛️ ${k.head}\n${k.lines.join('\n')}`;
  try{if(native())await plug('Share').share({text});else if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast('متن کتیبه کپی شد.')}}
  catch(e){if(!/cancel|abort/i.test(e?.name+' '+e?.message))toast('اشتراک‌گذاری نشد.')}}

/* کارت خانه و دیوان شهر */
function cityCard(){const d=cityData(),line=dabirLines(d)[0].t;let shot='';try{shot=localStorage.getItem(SHOT)||''}catch{}
  if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(shot))shot='';
  const alarm=d.chests?'صندوق گنج منتظر است!':d.offer?'رعیت فرمان می‌خواهند':d.army?'لشکر دیو حمله کرده!':d.creditors?'طلبکاران پشت دیوار!':d.dragon?'اژدهای گرانی!':d.bandits?'راهزنان!':d.demon?'دیو پشت دروازه است!':d.festival?FESTIVALS[d.festival][0]:'';
  return`<section class="citycard"><button class="cityshot" data-act="city"${shot&&d.own?` style="background-image:url(${shot})"`:''}><span><b>سرزمین من</b>${d.title} · ${num(d.built)} از ${num(STAGES.length)} بنا</span>${alarm?`<em>${alarm}</em>`:''}<i>ورود به سرزمین</i></button>
  ${d.next?`<div class="bar"><i style="width:${d.have/d.need*100}%"></i></div><span class="muted">تا «${d.next}»: ${num(d.need-d.have)} سنگ</span>`:''}
  <div class="citysay">${DABIR}<p>${esc(line)}</p></div>
  <div class="actions"><button class="ghost ai-btn" data-act="tab" data-v="ai">${isSerious()?'از دستیار بپرس':'از دبیر بپرس'}</button><button class="ghost" data-act="tab" data-v="guide">راهنما و تاریخ‌نامه</button></div></section>`}
function guideView(){const d=cityData(),k=inscription(d),bd=(state.city?.bday||'').split('-').map(Number);
  const table=rows=>rows.map(([a,b])=>`<div class="grow2"><b>${a}</b><span class="muted">${b}</span></div>`).join('');
  return`<section class="card"><h2>سرزمین تو</h2><p>لقب: <b>${d.title}</b> · جمعیت: <b>${num(d.pop)}</b> · سنگ‌ها: <b>${num(d.stones)}</b></p><button class="primary" data-act="city" style="width:100%;margin-top:8px">ورود به سرزمین</button></section>
  <section class="card"><h2>${k.head}</h2><div class="stone">${k.lines.map(x=>`<p>${esc(x)}</p>`).join('')}</div><button class="ghost" data-act="share" style="margin-top:8px">فرستادن برای دوستان (بدون مبلغ)</button></section>
  <section class="card"><h2>تاریخ‌نامه</h2>${chronicle(d).map(e=>`<div class="grow2"><b>${dayLabel(e.date)}</b><span>${esc(e.t)}</span></div>`).join('')}</section>
  <section class="card"><h2>شهر چطور رشد می‌کند؟</h2>${table([['روزِ خوب','در «سهم امروز» بمان: یک سنگ. روز بعد روی شهر می‌نشیند.'],['پرداخت قسط','در «وام‌هام» ثبتش کن: دو سنگ و یک نگهبان.'],['تمام کردن وام','چهار سنگ، تندیس زرین و سفیر همسایه.'],['پس‌انداز','حسابِ «پس‌انداز» خزانه را پر می‌کند و دفاع را بالا می‌برد.'],['روزِ بی‌خرج','اگر هیچ ثبت نکنی سنگ نمی‌آید. فردایش به دبیر بگو «خرجی نداشتم».']])}</section>
  <section class="card"><h2>بناها</h2>${STAGES.map((s,i)=>`<div class="grow2 ${i<d.built?'done':''}"><b>${i<d.built?'✓ ':''}${s[0]}</b><span class="muted">${num(s[1])} سنگ${i===d.built?` · ${num(d.have)} تا رسیده`:''}</span></div>`).join('')}<p class="muted" style="margin-top:8px">لقب‌ها: ${TITLES.map(t=>t[1]).join(' ← ')}</p></section>
  <section class="card"><h2>فرمانروایی</h2><p class="muted">رعیت گاهی یک چالشِ هفت‌روزه پیشنهاد می‌کنند؛ مثلاً سقفِ خرجِ کافه. دبیر در سرزمین می‌پرسد «قبول می‌کنی؟».</p>${table([['اگر انجام شود','۲ یا ۳ سنگ، یک صندوق گنج و دفاعِ بیشتر'],['اگر نشود','چیزی خراب نمی‌شود؛ فقط جایزه نمی‌گیری'],['اگر بگویی نه','یک هفته بعد دوباره می‌پرسد']])}${d.quest?`<p class="note" style="margin-top:8px">فرمانِ جاری: ${esc(d.quest.name)} (${num(d.quest.left)} روز مانده)</p>`:''}</section>
  <section class="card"><h2>صندوق گنج و غنیمت‌ها</h2><p class="muted">یک صندوقِ خوش‌آمد، بعد هر ۷ روزِ خوب، هر فرمانِ موفق و هر وامِ تمام‌شده یک صندوق. برای باز کردن، وارد سرزمین شو.</p>${PRIZES.map(([k,n])=>`<div class="grow2 ${d.prizes.includes(k)?'done':''}"><b>${d.prizes.includes(k)?'✓ '+n:'؟ هنوز پیدا نشده'}</b></div>`).join('')}</section>
  <section class="card"><h2>فیلم و قدم زدن</h2>${table([['🎬 فیلم تاریخ','دکمه‌اش داخل سرزمین است. شهر از برهوت تا امروز دوباره ساخته می‌شود و دبیر تعریف می‌کند.'],['🚶 قدم زدن','داخل سرزمین راه برو: دایرهٔ پایین برای حرکت، کشیدنِ انگشت برای نگاه کردن. نزدیک مردم شوی می‌توانی با آن‌ها حرف بزنی.']])}<p class="muted">برای امتحانِ همین حالا، پایینِ صفحه «امپراتوری کامل» را بزن.</p></section>
  <section class="card"><h2>دشمن‌ها</h2>${table([['دیو ولخرجی','یک روز از سهم بگذری پیدایش می‌شود. روزِ خوب که بیاید، فرار می‌کند.'],['لشکر دیو','دو روز بد پشت هم یا بیشتر.'],['سپاه طلبکاران','قسط یا پرداختِ عقب‌افتاده.'],['اژدهای گرانی','دلار، طلا یا تتر در یک روز ۳٪ یا بیشتر بالا برود.'],['راهزنان','از ۲۵ ماه به بعد، اگر موجودی به پرداخت‌ها نرسد.'],['قحطی','سه روز بد پشت هم و خزانهٔ خالی.']])}
    <p class="muted" style="margin-top:8px">دفاع تو از دیوار، قسط‌های داده‌شده، پس‌انداز و روزهای خوبِ پشت هم ساخته می‌شود. اگر ببازی دیوار ترک برمی‌دارد ولی هیچ بنایی نابود نمی‌شود.</p></section>
  <section class="card"><h2>مناسبت‌ها و اتفاق‌ها</h2>${table(Object.values(FESTIVALS).map(f=>[f[0]+' · '+f[1],f[2]]))}${table([['فصل‌ها','بهار شکوفه، تابستان آفتاب، پاییز برگ‌ریزان، زمستان برف'],['روزِ حقوق','وقتی واریزی با دستهٔ «حقوق» ثبت کنی، کاروان می‌رسد'],['جادوگرِ تخفیف','از ۲۵ هر ماه پرسه می‌زند'],...Object.values(RANDOMS).map(r=>[r[0],r[1]+' (تصادفی)'])])}</section>
  <section class="card"><h2>روز تولدت</h2><p class="muted">آن روز سرزمین چراغانی می‌شود.</p><div class="date" style="grid-template-columns:1fr 1.5fr"><select id="bdd" aria-label="روز"><option value="0">روز</option>${[...Array(31)].map((_,i)=>`<option value="${i+1}"${bd[1]===i+1?' selected':''}>${num(i+1)}</option>`).join('')}</select><select id="bdm" aria-label="ماه"><option value="0">ماه</option>${MONTHS.map((m,i)=>`<option value="${i+1}"${bd[0]===i+1?' selected':''}>${m}</option>`).join('')}</select></div></section>
  <section class="card"><h2>تماشای آینده</h2><p class="muted">فقط نمایش است و چیزی در دفترت عوض نمی‌شود.</p><div class="chips" style="flex-wrap:wrap">${[['start','برهوتِ روز اول'],['village','روستا'],['empire','امپراتوری کامل'],['war','جنگ'],['loot','همهٔ غنیمت‌ها'],['yalda','یلدا'],['nowruz','نوروز'],['winter','زمستان']].map(([v,l])=>`<button data-act="preview" data-v="${v}">${l}</button>`).join('')}</div></section>`}

function previewData(kind){const base={history:STAGES.map((s,i)=>({name:s[0],date:dayAfter(today(),i*4)})),prizes:[],chests:0,own:true,built:12,have:0,need:0,next:'',title:'شاهنشاه',pop:900,demon:0,army:0,creditors:0,dragon:'',bandits:false,battle:'',famine:false,fled:false,overdue:[],guards:6,finished:['۱','۲'],treasure:6,seen:12,ambassador:false,wizard:false,caravan:false,birthday:false,festival:'',season:'summer',random:'',night:false,dusk:false};
  const P={start:{built:0,have:0,need:1,next:STAGES[0][0],title:TITLES[0][1],pop:1,guards:0,finished:[],treasure:0,seen:0},
    village:{built:3,have:1,need:3,next:STAGES[3][0],title:'دهخدا',pop:150,guards:1,finished:[],treasure:1,seen:0,season:'spring',caravan:true},
    empire:{seen:0,caravan:true,ambassador:true},war:{demon:3,army:5,creditors:3,dragon:'دلار',bandits:true,battle:'hurt',dusk:true,season:'autumn'},
    loot:{prizes:PRIZES.map(p=>p[0])},yalda:{festival:'yalda',night:true,season:'autumn'},nowruz:{festival:'nowruz',season:'spring',birthday:true},winter:{season:'winter',wizard:true}};
  const say={loot:'همهٔ غنیمت‌ها یک‌جا. در بازیِ خودت یکی‌یکی از صندوق درمی‌آیند.',start:'روز اول: برهوت، باد و من. همه‌چیز از همین‌جا شروع می‌شود.',village:'چاه داریم، گندم داریم، غرغرِ رعیت هم داریم.',empire:'این می‌تواند مالِ تو باشد. حدود دو ماه روزِ خوب و قسطِ سر وقت لازم دارد.',war:'اگر چند روز ولخرجی کنی و قسط عقب بیفتد، این شکلی می‌شود. تماشایش کن و نگذار.',yalda:FESTIVALS.yalda[3],nowruz:FESTIVALS.nowruz[3],winter:'زمستان است. جادوگرِ تخفیف هم سرما را بهانه کرده.'};
  const x={...base,game:{coins:600,owned:[],robe:'',done:[],streak:1,debt:{left:60,total:100}},saved:64000000,ledger:{in:42000000,out:27500000,due:[{title:'قسط ۵ · وام نمونه',amount:3500000,days:3},{title:'اجاره',amount:12000000,days:18}]},...P[kind]};x.history=x.history.slice(0,x.built);return{...x,preview:true,lines:[{t:'(نمایش) '+say[kind]}]}}

let cityBox=null,cityPreview='';
function openCity(kind){if(cityBox)return;cityPreview=kind||'';cityBox=document.createElement('div');cityBox.className='cityview';
  cityBox.innerHTML='<iframe title="سرزمین من" src="city.html"></iframe><button class="cityx" data-act="cityClose" aria-label="بستن">✕</button>';document.body.append(cityBox);behind(true);document.querySelector('.cityview').inert=false}
function closeCity(){if(!cityBox)return;cityBox.remove();cityBox=null;behind(!!$('#lock'));render()}
const cityWin=()=>cityBox?.querySelector('iframe').contentWindow;
/* سکه و خرید: قیمت‌ها باید با ITEMS و MISSIONS در game.js یکی باشند */
const SHOP={h_gold:200,h_grey:160,r_blue:80,r_green:80,r_white:100,r_gold:150,d_flowers:60,d_banners:50,d_fountain:120,d_lanterns:90,d_lions:200},MISSION={talk:10,ride:15,fire:10};
const gameOf=c=>c?.game||{spent:0,bonus:0,owned:[],robe:'',done:[]};
function gameData(d){const g=gameOf(state.city),dates=[...new Set(state.tx.map(t=>t.date))].filter(x=>x>=d.start&&x<=today()).sort();
  let run=0,streakPay=0,prev='';for(const x of dates){run=prev&&dayAfter(prev,1)===x?run+1:1;if(run%3===0)streakPay+=40;prev=x}
  const coins=Math.max(0,60+d.good*5+d.pays.length*15+d.questsWon*30+dates.length*2+streakPay+g.bonus-g.spent);
  const owe=sum(state.debts.filter(x=>!x.done&&x.kind==='owe').map(x=>x.amount)),loans=state.loans.map(loanInfo);
  const left=sum(loans.map(i=>i.leftPay))+owe,total=sum(loans.map(i=>i.leftPay+i.paidAmount))+owe;
  const now=today()+':';
  return{coins,owned:g.owned,robe:g.robe,done:g.done.filter(k=>k.startsWith(now)).map(k=>k.slice(now.length)),streak:prev&&prev>=dayAfter(today(),-1)?run:0,debt:{left,total}}}
function sceneData(){if(cityPreview)return previewData(cityPreview);const d=cityData(),s={};
  for(const k of['own','built','have','need','next','title','pop','demon','army','creditors','dragon','bandits','battle','famine','fled','guards','finished','treasure','saved','seen','ambassador','wizard','caravan','birthday','festival','season','random','history','prizes','chests'])s[k]=d[k];
  const j=jal(today()),m=d.own?monthData(j.y,j.m):{in:0,out:0};
  s.ledger={in:m.in,out:m.out,due:d.own?upcoming(30).filter(x=>x.kind==='out').sort((a,b)=>a.date.localeCompare(b.date)).slice(0,6).map(x=>({title:x.title,amount:x.amount,days:daysTo(x.date)})):[]};
  if(d.own)s.game=gameData(d);
  return{...s,night:sky()==='night',dusk:sky()==='dusk'||sky()==='dawn',lines:dabirLines(d)}}
function sendCity(){cityWin()?.postMessage({type:'city',...sceneData()},'*')}
addEventListener('message',e=>{if(!cityBox||e.source!==cityWin()||!e.data)return;const m=e.data;
  if(m.type==='ready')sendCity();
  else if(m.type==='close')closeCity();
  else if(cityPreview){return}
  else if(m.type==='shown'){if(state.city&&!demo){const b=cityData().built;if(state.city.seen!==b){state.city.seen=b;save()}}}
  else if(m.type==='shot'){try{if(typeof m.img==='string'&&m.img.length<400000)localStorage.setItem(SHOT,m.img)}catch{}}
  else if(m.type==='zero'){if(state.city&&!demo){state.city.zero[dayAfter(today(),-1)]=1;save();sendCity()}}
  else if(m.type==='accept'||m.type==='decline'){const d=cityData();if(state.city&&!demo&&d.offer){const{kind,cat,limit,start}=d.offer;
      if(m.type==='accept')state.city.quests=[...state.city.quests,{kind,cat,limit,start}].slice(-60);else state.city.skip=today();save();sendCity()}}
  else if(m.type==='buy'||m.type==='equip'||m.type==='mission'){const d=cityData();if(!state.city||demo||!d.own)return;const g=gameOf(state.city),id=String(m.id);
    if(m.type==='buy'){const price=SHOP[id];if(!price||g.owned.includes(id)||gameData(d).coins<price)return;state.city.game={...g,spent:g.spent+price,owned:[...g.owned,id],robe:id[0]==='r'?id:g.robe}}
    else if(m.type==='equip'){if(id&&!g.owned.includes(id))return;state.city.game={...g,robe:id}}
    else{const key=today()+':'+id;if(!MISSION[id]||g.done.includes(key))return;state.city.game={...g,bonus:g.bonus+MISSION[id],done:[...g.done,key].slice(-60)}}
    save();sendCity()}
  else if(m.type==='chest'){const d=cityData();if(state.city&&!demo&&d.chests){const key=d.order[d.prizes.length];state.city.opened=d.prizes.length+1;save();
      const s=sceneData();s.lines=[{t:`از صندوق درآمد: ${PRIZES.find(p=>p[0]===key)[1]}! برو ببین کجا گذاشتمش.`},...s.lines];s.won=key;cityWin()?.postMessage({type:'city',...s},'*')}}
  else if(m.type==='quick'||m.type==='ask'||m.type==='guide'){closeCity();tab=m.type==='ask'?'ai':m.type==='guide'?'guide':'home';render();scrollTo(0,0);if(m.type==='quick')$('#quick')?.focus()}});
document.addEventListener('change',e=>{if(e.target.id!=='bdd'&&e.target.id!=='bdm')return;const d=+$('#bdd').value,m=+$('#bdm').value;if(!d||!m)return;
  if(!ready||demo)return toast('اول یک تراکنش ثبت کن تا سرزمینت ساخته شود.');cityData();state.city.bday=m+'-'+d;save();toast('تولدت ثبت شد.')});
