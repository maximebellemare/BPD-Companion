// Targeted missing UI labels found in native screenshot QA. Not a clinical/content review.
const KEYS = ['They stopped replying','Their tone changed','After an argument','Feeling rejected','A boundary was crossed','A misunderstanding','Need to bring something up','Hold...','SEE','TOUCH','HEAR','SMELL','TASTE'] as const;
const COPY: Record<string, readonly string[]> = {
 es:['Dejó de responder','Cambió su tono','Después de una discusión','Sentirme rechazado/a','Se cruzó un límite','Un malentendido','Necesito hablar de algo','Mantén…','VER','TOCAR','OÍR','OLER','SABOREAR'],
 fr:['La personne ne répond plus','Son ton a changé','Après une dispute','Sentiment de rejet','Une limite a été franchie','Un malentendu','Un sujet à aborder','Retenez votre souffle…','VOIR','TOUCHER','ENTENDRE','SENTIR','GOÛTER'],
 de:['Die Person antwortet nicht mehr','Der Ton hat sich verändert','Nach einem Streit','Sich zurückgewiesen fühlen','Eine Grenze wurde überschritten','Ein Missverständnis','Etwas ansprechen müssen','Halten…','SEHEN','BERÜHREN','HÖREN','RIECHEN','SCHMECKEN'],
 pt:['A pessoa parou de responder','O tom mudou','Depois de uma discussão','Sentir rejeição','Um limite foi ultrapassado','Um mal-entendido','Preciso conversar sobre algo','Segure…','VER','TOCAR','OUVIR','CHEIRAR','SABOREAR'],
 it:['La persona non risponde più','Il tono è cambiato','Dopo una discussione','Sentirsi rifiutati','È stato superato un limite','Un malinteso','Ho bisogno di parlare di qualcosa','Trattieni…','VEDERE','TOCCARE','SENTIRE','ODORARE','ASSAGGIARE'],
 ja:['相手から返信が来なくなった','相手の口調が変わった','口論の後','拒絶されたと感じる','境界線を越えられた','誤解があった','話し合いたいことがある','息を止めて…','見る','触れる','聞く','嗅ぐ','味わう'],
 ko:['상대가 답장을 멈춤','상대의 말투가 바뀜','다툰 후','거절당한 느낌','경계를 침범당함','오해가 생김','꺼내고 싶은 이야기가 있음','숨을 참으세요…','보기','만지기','듣기','냄새 맡기','맛보기'],
 'zh-Hant':['對方不再回覆','對方的語氣變了','爭吵之後','感到被拒絕','界線被越過','發生誤會','有件事需要談談','屏住呼吸…','看見','觸摸','聽見','聞到','品嚐'],
 nl:['De ander reageert niet meer','De toon veranderde','Na een ruzie','Je afgewezen voelen','Een grens is overschreden','Een misverstand','Iets moeten bespreken','Vasthouden…','ZIEN','AANRAKEN','HOREN','RUIKEN','PROEVEN'],
 sv:['Personen slutade svara','Tonläget förändrades','Efter ett gräl','Känna sig avvisad','En gräns överskreds','Ett missförstånd','Behöver ta upp något','Håll andan…','SE','RÖRA','HÖRA','LUKTA','SMAKA'],
 nb:['Personen sluttet å svare','Tonen endret seg','Etter en krangel','Føler seg avvist','En grense ble overskredet','En misforståelse','Må ta opp noe','Hold pusten…','SE','BERØRE','HØRE','LUKTE','SMAKE'],
 da:['Personen holdt op med at svare','Tonen ændrede sig','Efter et skænderi','Føler sig afvist','En grænse blev overskredet','En misforståelse','Har brug for at tage noget op','Hold vejret…','SE','RØRE','HØRE','LUGTE','SMAGE'],
 fi:['Toinen lakkasi vastaamasta','Äänensävy muuttui','Riidan jälkeen','Torjutuksi tulemisen tunne','Raja ylitettiin','Väärinkäsitys','Jokin asia pitäisi ottaa puheeksi','Pidätä hengitystä…','NÄHDÄ','KOSKETTAA','KUULLA','HAISTAA','MAISTAA'],
 pl:['Ta osoba przestała odpowiadać','Ton się zmienił','Po kłótni','Poczucie odrzucenia','Przekroczono granicę','Nieporozumienie','Trzeba poruszyć pewien temat','Wstrzymaj oddech…','ZOBACZYĆ','DOTKNĄĆ','USŁYSZEĆ','POCZUĆ ZAPACH','POSMAKOWAĆ'],
 tr:['Karşımdaki yanıt vermeyi bıraktı','Konuşma tonu değişti','Bir tartışmadan sonra','Reddedilmiş hissetmek','Bir sınır aşıldı','Bir yanlış anlaşılma','Bir konuyu açmam gerekiyor','Nefesini tut…','GÖRMEK','DOKUNMAK','DUYMAK','KOKLAMAK','TATMAK'],
 ar:['توقف الشخص عن الرد','تغيرت نبرة كلامه','بعد خلاف','الشعور بالرفض','تم تجاوز أحد الحدود','سوء فهم','أحتاج إلى طرح موضوع','احبس أنفاسك…','ترى','تلمس','تسمع','تشم','تتذوق'],
 cs:['Druhá osoba přestala odpovídat','Její tón se změnil','Po hádce','Pocit odmítnutí','Byla překročena hranice','Nedorozumění','Potřebuji něco probrat','Zadržte dech…','VIDĚT','DOTKNOUT SE','SLYŠET','CÍTIT VŮNI','OCHUTNAT'],
 he:['האדם הפסיק לענות','טון הדיבור השתנה','אחרי ויכוח','תחושת דחייה','נחצה גבול','אי־הבנה','יש נושא שצריך להעלות','עצרו את הנשימה…','לראות','לגעת','לשמוע','להריח','לטעום'],
 ro:['Persoana a încetat să răspundă','Tonul s-a schimbat','După o ceartă','Sentiment de respingere','O limită a fost încălcată','O neînțelegere','Trebuie să discut ceva','Ține respirația…','VEZI','ATINGI','AUZI','MIROȘI','GUȘTI'],
 el:['Το άλλο άτομο σταμάτησε να απαντά','Ο τόνος του άλλαξε','Μετά από καβγά','Αίσθημα απόρριψης','Παραβιάστηκε ένα όριο','Μια παρεξήγηση','Χρειάζεται να συζητήσω κάτι','Κρατήστε την αναπνοή…','ΒΛΕΠΕΤΕ','ΑΓΓΙΖΕΤΕ','ΑΚΟΥΤΕ','ΜΥΡΙΖΕΤΕ','ΓΕΥΕΣΤΕ'],
 hu:['A másik nem válaszol többé','Megváltozott a hangneme','Veszekedés után','Az elutasítottság érzése','Átléptek egy határt','Félreértés','Fel kell hoznom egy témát','Tartsd bent a levegőt…','LÁTNI','MEGÉRINTENI','HALLANI','SZAGOLNI','ÍZLELNI'],
 th:['อีกฝ่ายหยุดตอบข้อความ','น้ำเสียงของอีกฝ่ายเปลี่ยนไป','หลังการทะเลาะกัน','รู้สึกถูกปฏิเสธ','มีการล้ำเส้น','เกิดความเข้าใจผิด','มีเรื่องที่ต้องพูดคุย','กลั้นหายใจ…','มองเห็น','สัมผัส','ได้ยิน','ได้กลิ่น','ลิ้มรส'],
 vi:['Người đó ngừng trả lời','Giọng điệu của họ thay đổi','Sau một cuộc cãi vã','Cảm thấy bị từ chối','Một ranh giới đã bị vượt qua','Một sự hiểu lầm','Có điều cần trao đổi','Nín thở…','NHÌN','CHẠM','NGHE','NGỬI','NẾM'],
 id:['Orang itu berhenti membalas','Nada bicaranya berubah','Setelah bertengkar','Merasa ditolak','Batas pribadi dilanggar','Kesalahpahaman','Ada hal yang perlu dibicarakan','Tahan napas…','MELIHAT','MENYENTUH','MENDENGAR','MENCIUM','MENGECAP'],
 ms:['Orang itu berhenti membalas','Nada percakapannya berubah','Selepas pertengkaran','Berasa ditolak','Batas peribadi dilanggar','Salah faham','Ada perkara yang perlu dibincangkan','Tahan nafas…','MELIHAT','MENYENTUH','MENDENGAR','MENGHIDU','MERASA'],
 hi:['सामने वाले ने जवाब देना बंद कर दिया','उनका बोलने का लहजा बदल गया','बहस के बाद','अस्वीकृत महसूस करना','एक सीमा का उल्लंघन हुआ','गलतफ़हमी','किसी बात पर चर्चा करनी है','साँस रोकें…','देखना','छूना','सुनना','सूँघना','स्वाद लेना'],
 uk:['Людина перестала відповідати','Тон змінився','Після сварки','Відчуття відторгнення','Було порушено межу','Непорозуміння','Потрібно дещо обговорити','Затримайте дихання…','БАЧИТИ','ТОРКАТИСЯ','ЧУТИ','ВІДЧУВАТИ ЗАПАХ','СМАКУВАТИ'],
 'zh-Hans':['对方不再回复','对方的语气变了','争吵之后','感到被拒绝','界限被越过','发生误会','有件事需要谈谈','屏住呼吸…','看见','触摸','听见','闻到','品尝'],
};
export function getSupplementalStatic(language: string, english: string): string | undefined {
 const index = (KEYS as readonly string[]).indexOf(english);
 return index >= 0 ? COPY[language]?.[index] : undefined;
}
