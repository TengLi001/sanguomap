/* A deterministic, replayable story. No network, clock, or browser state. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LetterGame = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const VERSION = 1;
  const NIGHTS = {
    wind: {
      name: "东风夜",
      detail: "风急，芦苇滩难走；借风渡水，却比平日快。",
      reed: 2,
      ferry: 1,
    },
    mist: {
      name: "白雾夜",
      detail: "雾重，芦苇滩容易隐蔽；渡水要多花一刻辨认方向。",
      reed: 1,
      ferry: 2,
    },
    cold: {
      name: "寒潮夜",
      detail: "水冷，芦苇滩尚可通行；渡水前最好留些体力。",
      reed: 1,
      ferry: 1,
    },
  };
  const ITEMS = {
    seal: "营中腰牌",
    wrap: "油布",
    medicine: "伤药",
    guide: "老船工带路",
    witness: "同行的伤兵",
    warning: "可疑改令",
    copy: "抄下的原信",
    rope: "备用麻绳",
    boat: "修好的船",
    rescued: "接走候渡百姓",
    lamps: "辨过接应灯号",
    rumor: "听过新渡口传言",
    verified: "改令疑点已核实",
    exposed: "向守卒说明疑点",
    stamp: "守卒验过身份",
  };
  const ROUTES = {
    reed: "芦苇滩",
    town: "荒集",
    ridge: "山脊道",
  };
  const PLACES = [
    "出发营",
    "岔路",
    "途中",
    "哨棚",
    "旧柳渡",
    "江面",
    "接应营",
    "交信",
  ];
  const option = (id, label, hint, effect, next, after, requires) => ({
    id,
    label,
    hint,
    effect,
    next,
    after,
    requires,
  });
  function create(night = "wind") {
    if (!Object.hasOwn(NIGHTS, night)) night = "wind";
    return {
      version: VERSION,
      night,
      node: "prepare",
      time: 0,
      strength: 6,
      letter: 2,
      route: null,
      flags: {},
      path: [],
      log: [],
      ending: null,
    };
  }
  function scene(s) {
    const f = s.flags,
      n = NIGHTS[s.night];
    const node = (step, title, paragraphs, choices) => ({
      step,
      place: PLACES[step - 1],
      title,
      paragraphs,
      choices,
    });
    switch (s.node) {
      case "prepare":
        return node(
          1,
          "只能多带一件",
          [
            "赤壁江上的火光还没有亮起。你是接应队的一名传令兵，奉命把军报送到东岸营地。天亮后，接应船就会离开。",
            "你读过原信：接应仍在旧柳渡，以两盏低灯为记；没有另换渡口的命令。书吏催你出发，桌上三件物品只能再拿一件。",
          ],
          [
            option(
              "seal",
              "带营中腰牌",
              "便于过哨验明身份",
              { flags: ["seal"] },
              "route",
              "你把腰牌压在衣襟里。它证明身份，却不能证明别人的话。",
            ),
            option(
              "wrap",
              "带一块油布",
              "保护原信，渡水也能派上用场",
              { flags: ["wrap"] },
              "route",
              "信封多裹了一层油布。江上的水，比纸上的墨更容易留下痕迹。",
            ),
            option(
              "medicine",
              "带一包伤药",
              "遇见伤兵时可救人，省下搀扶的时间",
              { flags: ["medicine"] },
              "route",
              "你收下伤药。书吏低声道：沿江撤出来的人，未必都有你这样的运气。",
            ),
          ],
        );
      case "route":
        return node(
          2,
          "三条路，一夜风",
          [
            "离开营火，脚下的路分作三股。芦苇滩近，却湿滑；荒集绕一点，可能问到消息；山脊最远，但有旧哨棚。",
            n.detail + " 天亮前共有十二刻余裕，时间只随你的选择流逝。",
          ],
          [
            option(
              "reed",
              "穿芦苇滩",
              "赶近路，留意水边的人",
              { time: 3, strength: -n.reed, route: "reed" },
              "reed",
              "你钻入芦苇。衣摆被水浸透，身后的营火很快看不见了。",
            ),
            option(
              "town",
              "绕行荒集",
              "路稍远，消息比路更多",
              { time: 4, strength: -1, route: "town" },
              "town",
              "集市的灯只剩一盏。门板后有人望着你，也有人故意避开你的目光。",
            ),
            option(
              "ridge",
              "走山脊道",
              "路远而清楚，可以找到旧哨棚",
              { time: 5, strength: -1, route: "ridge" },
              "ridge",
              "你沿着山脊走。江面一片漆黑，远处的哨棚像一块浮在天边的墨。",
            ),
          ],
        );
      case "reed":
        return node(
          3,
          "芦苇里有人咳嗽",
          [
            "一个腿上带伤的兵伏在滩边。他攥着一截断绳，指向旧柳渡：‘有人在往哨棚塞改令，说接应换到了新渡。可我昨日听到的，明明不是这样。’",
            "他走不快，熟识水路的老船工却在不远处。你也可以继续独行。",
          ],
          [
            option(
              "heal",
              "给伤兵上药，带他同行",
              "他能作证，也能辨认营中守卒",
              { time: 1, flags: ["witness", "warning"], remove: ["medicine"] },
              "watch",
              "伤兵站起来跟上你。他记住你的援手，也愿在营门替你作证。",
              "medicine",
            ),
            option(
              "carry",
              "扶伤兵走到哨棚",
              "多费一刻和一点体力，得到证人",
              { time: 2, strength: -1, flags: ["witness", "warning"] },
              "watch",
              "你把他的手臂搭在肩上。他走一步，你就慢一步；改令的疑点却越来越清楚。",
            ),
            option(
              "guide",
              "托船工照看伤兵，请他指路",
              "记下疑点，渡水有人指引",
              { time: 1, flags: ["guide", "warning"] },
              "watch",
              "老船工记下伤兵的位置，替你画了道水线：到江心后，别追高处的灯。",
            ),
          ],
        );
      case "town":
        return node(
          3,
          "一张没有落款的纸",
          [
            "卖粥的老妇指着门板上一张新贴的纸：‘接应改往新渡。’纸上没有落款，却写着‘见高灯即进’。这和你出发前读的原信不同。",
            "旁边有一名军士，像是认得贴纸的人；老妇则说，旧柳渡还留着等船的人家。",
          ],
          [
            option(
              "ask",
              "追问军士这张纸的来历",
              "花一刻，核实改令疑点",
              { time: 1, flags: ["warning", "verified"] },
              "watch",
              "军士承认，纸是陌生人送来的，既无军印，也不肯说来自哪一营。你记下了他的证词。",
            ),
            option(
              "copy",
              "抄下纸上的改令",
              "不耽搁，把相互矛盾的消息一起带走",
              { flags: ["warning", "rumor"] },
              "watch",
              "你折好抄纸。它未必是真的，但正因为有人想让你相信，才值得留住。",
            ),
            option(
              "rest",
              "喝碗粥，向老妇问水路",
              "花一刻，恢复两点体力，得到指引",
              { time: 1, strength: 2, flags: ["guide", "rumor"] },
              "watch",
              "热粥缓过了寒意。老妇反复叮嘱：旧渡的接应是低灯，高灯从来没见过。",
            ),
          ],
        );
      case "ridge":
        return node(
          3,
          "空哨棚里的两件东西",
          [
            "旧哨棚已经撤空。一束干绳挂在梁上，桌上留下的换防簿还没合。江风吹动纸角，里面夹着一张‘接应改往新渡’的字条。",
            "你记得原信写的是旧柳渡。要看清这里的东西，就得停下脚步。",
          ],
          [
            option(
              "ledger",
              "对照换防簿与改令",
              "花一刻，核实疑点并抄存原信",
              { time: 1, flags: ["warning", "verified", "copy"] },
              "watch",
              "改令上的日期比换防簿早了一日，笔迹也不同。你抄下原信的要点，与它一并收好。",
            ),
            option(
              "rope",
              "拿上干绳，把字条带走",
              "渡水可用，不额外耗时",
              { flags: ["rope", "warning"] },
              "watch",
              "你把干绳斜挂肩头。字条仍来历不明，但你至少没有把它当作新命令。",
            ),
            option(
              "rest",
              "在背风处歇一刻",
              "恢复两点体力，记住字条的说法",
              { time: 1, strength: 2, flags: ["rumor"] },
              "watch",
              "腿脚渐渐暖起来。你记住字条提到的新渡，尚未核实它的来历。",
            ),
          ],
        );
      case "watch":
        return node(
          4,
          "哨棚前的拦问",
          [
            "一名守卒横过长矛，问你是哪一营的。他身后有人催促：‘改去新渡，旧渡今晚不接人。’",
            f.warning
              ? "你已经听过这道可疑改令。现在可以把疑点问得更清楚，也可以先过哨。"
              : "这道口头改令与你出发前读的原信冲突。眼前的人却都一副笃定的样子。",
          ],
          [
            option(
              "credential",
              "出示腰牌或已核实的线索",
              "花一刻，核对来处并留存原信要点",
              { time: 1, flags: ["stamp", "copy"] },
              "ferry",
              "守卒核对了你的凭据与原信，准你通行，又抄录了原信要点。",
              (x) =>
                x.flags.seal || x.flags.verified
                  ? null
                  : "需要营中腰牌或已核实的改令线索",
            ),
            option(
              "witness",
              "请同行伤兵说明身份",
              "花一刻，留存原信要点",
              { time: 1, flags: ["stamp", "copy"] },
              "ferry",
              "伤兵叫出了守卒的名字。对方收起长矛，替你抄录原信，低声说：‘认准旧渡。’",
              "witness",
            ),
            option(
              "question",
              "摊开原信，问清是谁改令",
              "花三刻，核实疑点并留存原信要点",
              { time: 3, flags: ["verified", "warning", "copy", "stamp"] },
              "ferry",
              "你坚持问到值哨的小吏。他没有收到正式改令，还帮你抄了一份原信：若纸湿了，至少有个底。",
            ),
            option(
              "detour",
              "绕过哨棚，从浅滩过去",
              "花一刻和两点体力，消息尚未核实",
              { time: 1, strength: -2, flags: ["rumor"] },
              "ferry",
              "你赶在下一轮巡哨前翻过浅滩。时间省下来了，那道改令却仍悬在心里。",
            ),
          ],
        );
      case "ferry":
        return node(
          5,
          "船只能这样开",
          [
            "旧柳渡只有一条漏水的小船。船旁等着一户人家，大人抱着熟睡的孩子；船夫说：‘补好船可以一起走。否则，只够你一个人先过去。’",
            f.rope || f.wrap
              ? "你带的东西可以补漏加固，花两刻便能让大家同渡。"
              : "岸边尚有木板，可以现补，只是要多花三刻。",
          ],
          [
            option(
              "repair",
              "用随身物品加固，一起渡",
              "花两刻，接走百姓；油布仍护着信",
              { time: 2, flags: ["boat", "rescued"] },
              "river",
              "你用随身物品补牢了船。孩子醒了，安静地望着你。船终于离岸。",
              (x) =>
                x.flags.rope || x.flags.wrap ? null : "需要备用麻绳或油布",
            ),
            option(
              "boards",
              "找木板补船，一起渡",
              "花三刻和一点体力，接走百姓",
              { time: 3, strength: -1, flags: ["boat", "rescued"] },
              "river",
              "木板被你钉得歪歪斜斜，却挡住了水。船夫把一家人接上来，向你点了点头。",
            ),
            option(
              "alone",
              "请船夫先送军报",
              "立即离岸，百姓留在岸边；漏船渡水更吃力",
              { flags: [] },
              "river",
              "你坐进船头。岸边的人没有拦你，孩子的哭声却一直跟到了江上。",
            ),
          ],
        );
      case "river": {
        const crossing = f.guide ? 1 : n.ferry;
        const strain =
          crossing +
          (s.night === "cold" && !f.guide ? 1 : 0) +
          (f.boat ? 0 : 1);
        return node(
          6,
          "水上有两处灯",
          [
            "小船驶入黑水。新渡方向挂着一盏高灯，旧渡方向有两点低光，时隐时现。船底又涌上水，船夫腾不出手辨认灯号。",
            f.guide
              ? "你记得有人指过的水路：别追高灯。原信里也写着两盏低灯。"
              : "原信说认两盏低灯，但你听见的改令指向新渡。船正被水推着往下游漂。",
            f.wrap
              ? "信封仍被油布护着，可以放心腾出双手。"
              : "信封只在怀里；若一边护船一边赶路，字迹可能受潮。",
          ],
          [
            option(
              "row",
              "撑住船身，辨灯靠旧渡",
              "渡水较快，耗体力；无油布时原信受潮",
              {
                time: crossing,
                strength: -strain,
                letter: f.wrap ? 0 : -1,
                flags: ["lamps"],
              },
              "gate",
              "你咬住牙撑稳船。两盏低灯终于连成岸线。" +
                (f.wrap ? "油布里的信完好。" : "信角已湿，墨迹晕开了一小片。"),
            ),
            option(
              "bail",
              "先舀水护信，再认两盏低灯",
              "多花一刻，不耗体力，保住原信",
              { time: crossing + 1, flags: ["lamps"] },
              "gate",
              "你把水一瓢瓢舀出去。等船身平稳，旧渡的两盏低灯重新出现在视线里。",
            ),
            option(
              "highlamp",
              "跟随改令，赶往高灯处",
              "花一刻，不耗体力；与原信灯号冲突",
              { time: 1, flags: ["wrongbank"], letter: f.wrap ? 0 : -1 },
              "gate",
              "高灯很快变近，却没有人摇灯回应。岸上的旗色，也和出发营的不同。",
            ),
          ],
        );
      }
      case "gate": {
        if (f.wrongbank)
          return node(
            7,
            "灯后没有接应",
            [
              "高灯照着一座已经撤空的哨口。船夫终于看清岸上的旧旗，摇头道：‘这里不是接应营。’",
              "你还可以折回去。重新靠岸并核验身份需要三刻；若留下等人，便再也赶不上旧渡的船。",
            ],
            [
              option(
                "return",
                "立即折回两盏低灯处",
                "花三刻，重新靠岸并完成核验",
                { time: 3, flags: ["lamps", "corrected", "stamp"] },
                "report",
                "你让船夫掉头。旧渡的灯还没有灭，守卒核过信，才放你入营。这次，你不再只凭一句改令辨路。",
              ),
              option(
                "wait",
                "相信改令，在高灯下等候",
                "结束这一局：放弃原信指定的接应点",
                { force: "misled" },
                "end",
                "你选择留在高灯下。直到东方发白，也没有接应船来。",
              ),
            ],
          );
        const wetDelay = s.letter < 2 && !f.copy ? 2 : 1;
        return node(
          7,
          "营门只剩最后一轮验问",
          [
            "两盏低灯下，守卒让你报出来处。营内的人已在收缆，接应船一离岸，这封信就只能追着天光走了。",
            f.stamp || f.witness || f.seal
              ? "你有可以验明身份的凭据。"
              : "你没有现成凭据，但原信与其抄件仍可以交由守卒核对。",
            wetDelay === 2
              ? "原信受潮，又没有抄件。若需要凭信核验，就得多花一刻辨字。"
              : "原信或抄件可供核验，不必额外辨认湿字。",
          ],
          [
            option(
              "pass",
              "凭身份入营",
              "不额外耗时",
              {},
              "report",
              "守卒验过凭据，给你让开一道缝。营中书吏已经伸手来接信。",
              (x) =>
                x.flags.stamp || x.flags.witness || x.flags.seal
                  ? null
                  : "需要腰牌、同行伤兵或哨棚验记",
            ),
            option(
              "check",
              "请守卒核对原信或抄件",
              `花${wetDelay === 2 ? "两" : "一"}刻，完成核验`,
              { time: wetDelay, flags: ["stamp"] },
              "report",
              "守卒借灯核对字句，终于放你进营。船缆还在，书吏也还在。",
            ),
          ],
        );
      }
      case "report":
        return node(
          8,
          "信交出去，话怎么说",
          [
            "书吏将灯挑亮：‘信先给我。路上可有异动？’你听见船工在外面催最后一遍开船。",
            f.verified
              ? "你核实过那张改令的疑点，能说清它为什么不可信。"
              : f.warning || f.rumor
                ? "你听过与原信矛盾的改令，但手里的证据并不齐全。"
                : "你记得出发时的原信，也记得沿途有人说过相反的话。",
          ],
          [
            option(
              "evidence",
              "交信，并说明核实过的改令疑点",
              "以原信、线索和核查结果作证",
              { flags: ["exposed"], report: "evidence" },
              "end",
              "你把一路的线索摆到灯下：纸从哪来，话是谁说，哪一处对不上。书吏停下了笔。",
              "verified",
            ),
            option(
              "uncertain",
              "交信，说明有未经核实的改令",
              "把确定与不确定的消息分开报告",
              { flags: ["exposed"], report: "uncertain" },
              "end",
              "你说清原信写了什么，也说明哪些只是途中听闻。书吏另记一行，派人去查。",
            ),
            option(
              "silent",
              "只交原信，不提途中听闻",
              "完成传信；改令疑点将无人过问",
              { report: "silent" },
              "end",
              "信被收进匣子。你退到帐外，那道来历不明的改令仍在江边流传。",
            ),
          ],
        );
      default:
        throw new Error("未知剧情节点");
    }
  }
  function reason(s, c) {
    if (typeof c.requires === "string" && !s.flags[c.requires])
      return "需要" + ITEMS[c.requires];
    if (typeof c.requires === "function") {
      const why = c.requires(s);
      if (why) return why;
    }
    if (s.strength + (c.effect.strength || 0) < 0)
      return "体力不足，可选其他办法";
    return null;
  }
  function view(s) {
    if (s.ending) return null;
    const v = scene(s);
    return {
      ...v,
      choices: v.choices.map((c) => ({
        id: c.id,
        label: c.label,
        hint: c.hint,
        disabled: reason(s, c),
        time: c.effect.time || 0,
        strength: c.effect.strength || 0,
        late: s.time + (c.effect.time || 0) > 12,
      })),
    };
  }
  function outcome(s, kind) {
    const f = s.flags;
    if (kind === "late")
      return {
        id: "late",
        title: "差一步天明",
        seal: "迟至",
        success: false,
        text: "天边亮了。等你能够把军报交到书吏手里时，接应船已经离岸。你保住了信与沿途的线索，却错过了它们最要紧的时刻。",
        lesson:
          "十二刻已经用尽。复盘里可以看到每一步花费；尝试少绕一程，或用随身物品节省补船时间。",
      };
    if (kind === "misled")
      return {
        id: "misled",
        title: "高灯下的空岸",
        seal: "误渡",
        success: false,
        text: "你一直等到了天亮。高灯是真的，改令却没有来处。原信上的两盏低灯，在另一处岸边熄灭。",
        lesson:
          "原信、渡口传言与灯号互相冲突时，可以先核实。走错后也有一次折返的机会。",
      };
    if (s.report === "silent")
      return {
        id: "quiet",
        title: "信到，疑云未散",
        seal: "送达",
        success: true,
        text: "军报及时交到了书吏手中。只是那道没有落款的改令无人追查，后来又有人被它引向空岸。",
        lesson:
          "你完成了传信。如果愿意多说一句，也可以把未经核实的消息作为疑点报告，无需冒充已经查明。",
      };
    if (f.rescued && s.report === "evidence")
      return {
        id: "lanterns",
        title: "两岸灯明",
        seal: "明察",
        success: true,
        text: "信交到了，改令的疑点也有了查证依据。渡来的孩子趴在母亲肩头，睡得很沉。你没改变江上的大战，却让几个人等到了天亮。",
        lesson:
          "这条路同时保住了时限、证据和候渡的人。再换一夜风雾，原来的安排还来得及吗？",
      };
    if (s.report === "evidence")
      return {
        id: "truth",
        title: "把疑点送进灯下",
        seal: "辨伪",
        success: true,
        text: "书吏收下军报，又把那张改令单独封存。你没有照着陌生人的话走，也没有把怀疑当成证据。江边的灯号终于有了明白的解释。",
        lesson:
          "你核实并报告了线索。若下次想接走候渡的人，可以提前准备补船物品，或从路线中省下时间。",
      };
    if (f.rescued)
      return {
        id: "company",
        title: "有人与你一同抵岸",
        seal: "同渡",
        success: true,
        text: "军报送到，你把听到的疑点也如实说了。书吏派人核查时，渡来的那户人家已在营火旁坐下。今晚并非所有问题都有答案，但有人活着抵岸了。",
        lesson:
          "你完成了传信与救人。要进一步查清改令，可以在荒集、哨棚或山脊道上多问一步。",
      };
    return {
      id: "delivered",
      title: "一封信的分量",
      seal: "守信",
      success: true,
      text: "军报赶在开船前送达。你向书吏讲明哪些亲眼所见，哪些尚待核查。他记下你的话，让你先去喝一碗热粥。",
      lesson:
        "你守住了时限，也没有隐瞒疑点。另一条路上，还可能有人能帮你辨清它的来历。",
    };
  }
  function choose(state, id) {
    if (state.ending) throw new Error("这一局已经结束");
    const v = scene(state),
      c = v.choices.find((x) => x.id === id);
    if (!c || reason(state, c)) throw new Error("当前选择不可用");
    const s = JSON.parse(JSON.stringify(state)),
      e = c.effect;
    s.time += e.time || 0;
    s.strength = Math.min(8, s.strength + (e.strength || 0));
    s.letter = Math.max(0, s.letter + (e.letter || 0));
    for (const flag of e.flags || []) s.flags[flag] = true;
    for (const flag of e.remove || []) delete s.flags[flag];
    if (e.route) s.route = e.route;
    if (e.report) s.report = e.report;
    s.path.push(id);
    s.log.push({
      step: v.step,
      title: v.title,
      place: v.place,
      choice: c.label,
      after: c.after,
      time: e.time || 0,
      strength: s.strength - state.strength,
      total: s.time,
      letter: s.letter < state.letter,
    });
    s.node = c.next;
    if (s.time > 12) s.ending = outcome(s, "late");
    else if (e.force) s.ending = outcome(s, e.force);
    else if (c.next === "end") s.ending = outcome(s);
    return s;
  }
  function save(s) {
    return { version: VERSION, night: s.night, path: s.path.slice() };
  }
  function restore(raw) {
    if (
      !raw ||
      raw.version !== VERSION ||
      !Object.hasOwn(NIGHTS, raw.night) ||
      !Array.isArray(raw.path) ||
      raw.path.length > 8
    )
      throw new Error("存档版本或内容不兼容");
    let s = create(raw.night);
    for (const id of raw.path) {
      if (typeof id !== "string") throw new Error("存档损坏");
      s = choose(s, id);
    }
    return s;
  }
  return Object.freeze({
    VERSION,
    NIGHTS,
    ITEMS,
    ROUTES,
    PLACES,
    create,
    view,
    choose,
    save,
    restore,
  });
});
