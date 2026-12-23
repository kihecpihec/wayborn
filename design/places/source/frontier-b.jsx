<Frame name="B · The round" y={1000} flex="row" gap={60}>
  <Frame name="11 · Before the round" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
    <Rectangle name="The summit" x={-1} y={-2} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "6e01d9262fff6286eaa4fb5fb92e9dfd6af39ea1"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={366} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Frontier</Text>
      </Frame>
      <Frame name="Actions" flex="row">
        <Frame name="Refresh" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:rotate-cw" size={22} color="#F9FAFF" />
        </Frame>
        <Frame name="Rules" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:info" size={22} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Boards" x={20} y={98} flex="row" w={350} h={44}>
      <Frame name="Standings" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#88EDC0" size={16} weight="bold" lineHeight={21}>Standings</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC0" rounded={2} />
      </Frame>
      <Frame name="Leagues" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Leagues</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC000" rounded={2} />
      </Frame>
    </Frame>
    <Frame name="Area" x={20} y={146} flex="row" w={350} h={44} items="center" p={4} bg="#1A2036E6" rounded={14}>
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={15} weight="bold" lineHeight={20}>National</Text>
      </Frame>
    </Frame>
    <Frame name="Board" x={20} y={196} flex="col" gap={1}>
      <Frame name="Area picker" flex="row" gap={5} items="center">
        <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Maribor</Text>
        <Icon name="lucide:chevron-down" size={18} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={13} weight={600} lineHeight={17}>Round 1 of 8</Text>
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>Scheduled</Text>
    </Frame>
    <Frame name="Activity filter" x={222} y={198} flex="row" w={148} h={44} gap={7} justify="center" items="center" bg="#1A2036E6" rounded={22}>
      <Icon name="lucide:footprints" size={17} color="#F9FAFF" />
      <Text color="#F9FAFF" weight="bold" lineHeight={18}>All activities</Text>
      <Icon name="lucide:chevron-down" size={15} color="#F9FAFF" />
    </Frame>
    <Frame name="Podium 2" x={13} y={440} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#C6DEFF" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>2</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 1" x={137} y={406} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFCE51" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>1</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 3" x={261} y={460} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFA579" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>3</Text>
      </Frame>
    </Frame>
    <Frame name="Line" y={566} flex="row" w={390} h={29} justify="center">
      <Text color="#F9FAFF" size={22} weight={800} lineHeight={29}>The round starts Monday</Text>
    </Frame>
    <Frame name="Line" y={608} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>The first round starts at 01:00. Each season</Text>
    </Frame>
    <Frame name="Line" y={629} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>has eight rounds of 14 days.</Text>
    </Frame>
    <Frame name="Rules and rewards" x={20} y={690} flex="row" w={350} h={52} justify="between" items="center">
      <Frame name="Label" flex="row" gap={16} items="center">
        <Icon name="lucide:gift" size={22} color="#C6DEFF" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Rules and rewards</Text>
      </Frame>
      <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="12 · Waiting for more players" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
    <Rectangle name="The summit" x={-1} y={-2} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "38a244611a25e633b360f589eab1970f2186f1aa"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={366} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Frontier</Text>
      </Frame>
      <Frame name="Actions" flex="row">
        <Frame name="Refresh" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:rotate-cw" size={22} color="#F9FAFF" />
        </Frame>
        <Frame name="Rules" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:info" size={22} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Boards" x={20} y={98} flex="row" w={350} h={44}>
      <Frame name="Standings" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#88EDC0" size={16} weight="bold" lineHeight={21}>Standings</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC0" rounded={2} />
      </Frame>
      <Frame name="Leagues" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Leagues</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC000" rounded={2} />
      </Frame>
    </Frame>
    <Frame name="Area" x={20} y={146} flex="row" w={350} h={44} items="center" p={4} bg="#1A2036E6" rounded={14}>
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={15} weight="bold" lineHeight={20}>National</Text>
      </Frame>
    </Frame>
    <Frame name="Board" x={20} y={196} flex="col" gap={1}>
      <Frame name="Area picker" flex="row" gap={5} items="center">
        <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Hoče-Slivnica</Text>
        <Icon name="lucide:chevron-down" size={18} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={13} weight={600} lineHeight={17}>Round 3 of 8</Text>
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>6d 4h left</Text>
    </Frame>
    <Frame name="Activity filter" x={222} y={198} flex="row" w={148} h={44} gap={7} justify="center" items="center" bg="#1A2036E6" rounded={22}>
      <Icon name="lucide:footprints" size={17} color="#F9FAFF" />
      <Text color="#F9FAFF" weight="bold" lineHeight={18}>All activities</Text>
      <Icon name="lucide:chevron-down" size={15} color="#F9FAFF" />
    </Frame>
    <Frame name="Podium 2" x={13} y={440} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#C6DEFF" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>2</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 1" x={137} y={406} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFCE51" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>1</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 3" x={261} y={460} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFA579" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>3</Text>
      </Frame>
    </Frame>
    <Frame name="Your place" x={16} y={546} w={358} h={66} bg="#C6DEFF" rounded={14}>
      <Frame name="Rank" x={8} y={9} flex="row" w={42} h={46} justify="center" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>–</Text>
      </Frame>
      <Rectangle name="You" x={54} y={10} w={40} h={46} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9a537b9c1f67cfb3d3443a1c9eef465683b390ee"
        }
      ]} />
      <Frame name="Text" x={106} y={11} flex="col" gap={1}>
        <Text color="#141821" size={16} weight={800} lineHeight={21}>Trailkeeper</Text>
        <Text color="#141821" weight={600} lineHeight={18}>Qualified</Text>
      </Frame>
      <Frame name="Points" x={250} y={12} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>14</Text>
        <Text color="#141821" weight={800} lineHeight={18}>pts</Text>
      </Frame>
    </Frame>
    <Frame name="Line" y={636} flex="row" w={390} h={26} justify="center">
      <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>Waiting for more players</Text>
    </Frame>
    <Frame name="Line" y={672} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>Places appear once five qualifying players</Text>
    </Frame>
    <Frame name="Line" y={693} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>are visible on this board.</Text>
    </Frame>
    <Frame name="View national standings" x={20} y={738} flex="row" w={350} h={52} justify="between" items="center">
      <Frame name="Label" flex="row" gap={16} items="center">
        <Icon name="lucide:globe" size={22} color="#C6DEFF" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>View national standings</Text>
      </Frame>
      <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="13 · Results in review" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
    <Rectangle name="The summit" x={-1} y={-2} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "38a244611a25e633b360f589eab1970f2186f1aa"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={366} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Frontier</Text>
      </Frame>
      <Frame name="Actions" flex="row">
        <Frame name="Refresh" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:rotate-cw" size={22} color="#F9FAFF" />
        </Frame>
        <Frame name="Rules" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:info" size={22} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Boards" x={20} y={98} flex="row" w={350} h={44}>
      <Frame name="Standings" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#88EDC0" size={16} weight="bold" lineHeight={21}>Standings</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC0" rounded={2} />
      </Frame>
      <Frame name="Leagues" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Leagues</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC000" rounded={2} />
      </Frame>
    </Frame>
    <Frame name="Area" x={20} y={146} flex="row" w={350} h={44} items="center" p={4} bg="#1A2036E6" rounded={14}>
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={15} weight="bold" lineHeight={20}>National</Text>
      </Frame>
    </Frame>
    <Frame name="Board" x={20} y={196} flex="col" gap={1}>
      <Frame name="Area picker" flex="row" gap={5} items="center">
        <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Maribor</Text>
        <Icon name="lucide:chevron-down" size={18} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={13} weight={600} lineHeight={17}>Round 3 of 8</Text>
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>In review</Text>
    </Frame>
    <Frame name="Activity filter" x={222} y={198} flex="row" w={148} h={44} gap={7} justify="center" items="center" bg="#1A2036E6" rounded={22}>
      <Icon name="lucide:footprints" size={17} color="#F9FAFF" />
      <Text color="#F9FAFF" weight="bold" lineHeight={18}>All activities</Text>
      <Icon name="lucide:chevron-down" size={15} color="#F9FAFF" />
    </Frame>
    <Rectangle name="Luka" x={29} y={308} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "df2ea5f6d093c7694f28bdd59f4cdfc9eca2029c"
      }
    ]} />
    <Rectangle name="Maja" x={153} y={268} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "9faa7d2438d1153a9ab28871c76831b4a63aa39b"
      }
    ]} />
    <Rectangle name="Tine" x={277} y={332} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "138bbd1e0f7d939b5bf993a2e6ed115726731e8d"
      }
    ]} />
    <Frame name="Crown" x={180} y={237} flex="row" w={30} h={30}>
      <Icon name="lucide:crown" size={30} color="#FFCE51" />
    </Frame>
    <Frame name="Podium 2" x={13} y={436} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#C6DEFF" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>2</Text>
      </Frame>
      <Frame name="Plate" flex="col" items="center" pt={4}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Luka</Text>
        <Text color="#F9FAFF" weight="bold" lineHeight={18}>71 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 1" x={137} y={402} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFCE51" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>1</Text>
      </Frame>
      <Frame name="Plate" flex="col" items="center" pt={4}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Maja</Text>
        <Text color="#F9FAFF" weight="bold" lineHeight={18}>84 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 3" x={261} y={454} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFA579" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>3</Text>
      </Frame>
      <Frame name="Plate" flex="col" items="center" pt={4}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Tine</Text>
        <Text color="#F9FAFF" weight="bold" lineHeight={18}>66 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Your place" x={16} y={546} w={358} h={66} bg="#C6DEFF" rounded={14}>
      <Frame name="Rank" x={8} y={9} flex="row" w={42} h={46} justify="center" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>4</Text>
      </Frame>
      <Rectangle name="You" x={54} y={10} w={40} h={46} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9a537b9c1f67cfb3d3443a1c9eef465683b390ee"
        }
      ]} />
      <Frame name="Text" x={106} y={11} flex="col" gap={1}>
        <Text color="#141821" size={16} weight={800} lineHeight={21}>Trailkeeper</Text>
        <Text color="#141821" weight={600} lineHeight={18}>Final tomorrow at 01:00</Text>
      </Frame>
      <Frame name="Points" x={250} y={12} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>62</Text>
        <Text color="#141821" weight={800} lineHeight={18}>pts</Text>
      </Frame>
    </Frame>
    <Frame name="Nika" x={16} y={620} w={358} h={56}>
      <Frame name="Rank" x={2} flex="row" w={42} h={52} justify="center" items="center">
        <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>5</Text>
      </Frame>
      <Rectangle name="Ledge" x={47} y={52} w={54} h={4} bg="#EEF4FF" />
      <Rectangle name="Rule" x={101} y={53} w={257} h={1} bg="#46548A" />
      <Rectangle name="Climber" x={54} y={6} w={40} h={46} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "aacddb202ed60d28eea8ab4888f5c1da04ce68cf"
        }
      ]} />
      <Frame name="Line" x={114} flex="row" w={244} h={52} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Nika</Text>
        <Frame name="Points" flex="row" gap={8} items="center">
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>58 pts</Text>
          <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Jan" x={16} y={676} w={358} h={56}>
      <Frame name="Rank" x={2} flex="row" w={42} h={52} justify="center" items="center">
        <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>6</Text>
      </Frame>
      <Rectangle name="Ledge" x={47} y={52} w={54} h={4} bg="#EEF4FF" />
      <Rectangle name="Rule" x={101} y={53} w={257} h={1} bg="#46548A" />
      <Rectangle name="Climber" x={54} y={6} w={40} h={46} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "4493aa984c01cd0443f147dd1b2547393b6e3218"
        }
      ]} />
      <Frame name="Line" x={114} flex="row" w={244} h={52} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Jan</Text>
        <Frame name="Points" flex="row" gap={8} items="center">
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>54 pts</Text>
          <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Eva" x={16} y={732} w={358} h={56}>
      <Frame name="Rank" x={2} flex="row" w={42} h={52} justify="center" items="center">
        <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>7</Text>
      </Frame>
      <Rectangle name="Ledge" x={47} y={52} w={54} h={4} bg="#EEF4FF" />
      <Rectangle name="Rule" x={101} y={53} w={257} h={1} bg="#46548A" />
      <Rectangle name="Climber" x={54} y={6} w={40} h={46} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "e64ee04859d88143518877a1174d7d3b743c3e7b"
        }
      ]} />
      <Frame name="Line" x={114} flex="row" w={244} h={52} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Eva</Text>
        <Frame name="Points" flex="row" gap={8} items="center">
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>50 pts</Text>
          <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="14 · Points being counted" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
    <Rectangle name="The summit" x={-1} y={-2} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2d3fc0c3f443a59763027e567f5492c21b633af1"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={366} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Frontier</Text>
      </Frame>
      <Frame name="Actions" flex="row">
        <Frame name="Refresh" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:rotate-cw" size={22} color="#F9FAFF" />
        </Frame>
        <Frame name="Rules" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:info" size={22} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Boards" x={20} y={98} flex="row" w={350} h={44}>
      <Frame name="Standings" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#88EDC0" size={16} weight="bold" lineHeight={21}>Standings</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC0" rounded={2} />
      </Frame>
      <Frame name="Leagues" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Leagues</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC000" rounded={2} />
      </Frame>
    </Frame>
    <Frame name="Area" x={20} y={146} flex="row" w={350} h={44} items="center" p={4} bg="#1A2036E6" rounded={14}>
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={15} weight="bold" lineHeight={20}>National</Text>
      </Frame>
    </Frame>
    <Frame name="Board" x={20} y={196} flex="col" gap={1}>
      <Frame name="Area picker" flex="row" gap={5} items="center">
        <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Maribor</Text>
        <Icon name="lucide:chevron-down" size={18} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={13} weight={600} lineHeight={17}>Round 3 of 8</Text>
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>Updating</Text>
    </Frame>
    <Frame name="Activity filter" x={222} y={198} flex="row" w={148} h={44} gap={7} justify="center" items="center" bg="#1A2036E6" rounded={22}>
      <Icon name="lucide:footprints" size={17} color="#F9FAFF" />
      <Text color="#F9FAFF" weight="bold" lineHeight={18}>All activities</Text>
      <Icon name="lucide:chevron-down" size={15} color="#F9FAFF" />
    </Frame>
    <Frame name="Line" y={566} flex="row" w={390} h={29} justify="center">
      <Text color="#F9FAFF" size={22} weight={800} lineHeight={29}>Updating standings</Text>
    </Frame>
    <Frame name="Line" y={608} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>We’re counting this round’s points.</Text>
    </Frame>
    <Frame name="Line" y={629} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>Your captures are saved.</Text>
    </Frame>
    <Frame name="Try again" x={20} y={680} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#4A5C92" rounded={14}>
      <Icon name="lucide:rotate-cw" size={20} color="#F9FAFF" />
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Try again</Text>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="15 · Your result" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
    <Rectangle name="The summit" x={-1} y={-2} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7a676f1837a97a0944d8d4731023b040796ed161"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={366} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Frontier</Text>
      </Frame>
      <Frame name="Actions" flex="row">
        <Frame name="Refresh" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:rotate-cw" size={22} color="#F9FAFF" />
        </Frame>
        <Frame name="Rules" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:info" size={22} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Boards" x={20} y={98} flex="row" w={350} h={44}>
      <Frame name="Standings" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#88EDC0" size={16} weight="bold" lineHeight={21}>Standings</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC0" rounded={2} />
      </Frame>
      <Frame name="Leagues" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Leagues</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC000" rounded={2} />
      </Frame>
    </Frame>
    <Frame name="Area" x={20} y={146} flex="row" w={350} h={44} items="center" p={4} bg="#1A2036E6" rounded={14}>
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={15} weight="bold" lineHeight={20}>National</Text>
      </Frame>
    </Frame>
    <Frame name="Board" x={20} y={196} flex="col" gap={1}>
      <Frame name="Area picker" flex="row" gap={5} items="center">
        <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Maribor</Text>
        <Icon name="lucide:chevron-down" size={18} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={13} weight={600} lineHeight={17}>Round 3 of 8</Text>
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>Finished</Text>
    </Frame>
    <Frame name="Activity filter" x={222} y={198} flex="row" w={148} h={44} gap={7} justify="center" items="center" bg="#1A2036E6" rounded={22}>
      <Icon name="lucide:footprints" size={17} color="#F9FAFF" />
      <Text color="#F9FAFF" weight="bold" lineHeight={18}>All activities</Text>
      <Icon name="lucide:chevron-down" size={15} color="#F9FAFF" />
    </Frame>
    <Rectangle name="Shadow" x={153} y={330} w={84} h={20} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "c70874ccd1fd7f1afd643d7882c7311e9a3ae8f5"
      }
    ]} />
    <Rectangle name="You" x={153} y={238} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Frame name="Rank" x={178} y={358} flex="row" w={34} h={30} justify="center" items="center" bg="#FFA579" rounded={8}>
      <Text color="#141821" size={18} weight={900} lineHeight={23}>3</Text>
    </Frame>
    <Frame name="Line" y={452} flex="row" w={390} h={20} justify="center">
      <Text color="#FFCE51" size={15} weight="bold" lineHeight={20}>Round 3  ·  Final result</Text>
    </Frame>
    <Frame name="Title" y={478} flex="row" w={390} h={52} justify="center">
      <Text color="#F9FAFF" size={40} font="Pixelify Sans" weight={600}>3rd in Maribor</Text>
    </Frame>
    <Frame name="Line" y={540} flex="row" w={390} h={26} justify="center">
      <Text color="#88EDC0" size={20} weight={800} lineHeight={26}>67 points</Text>
    </Frame>
    <Frame name="Rules and rewards" x={20} y={612} flex="row" w={350} h={52} justify="between" items="center">
      <Frame name="Label" flex="row" gap={16} items="center">
        <Icon name="lucide:gift" size={22} color="#C6DEFF" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Rules and rewards</Text>
      </Frame>
      <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
    </Frame>
    <Rectangle name="Rule" x={58} y={664} w={312} h={1} bg="#46548A" />
    <Frame name="Season history" x={20} y={665} flex="row" w={350} h={52} justify="between" items="center">
      <Frame name="Label" flex="row" gap={16} items="center">
        <Icon name="lucide:history" size={22} color="#C6DEFF" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Season history</Text>
      </Frame>
      <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="16 · Round cancelled" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
    <Rectangle name="The summit" x={-1} y={-2} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b491d53184ec173735f8f1c17da9a3f6bfdc4a84"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={366} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Frontier</Text>
      </Frame>
      <Frame name="Actions" flex="row">
        <Frame name="Refresh" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:rotate-cw" size={22} color="#F9FAFF" />
        </Frame>
        <Frame name="Rules" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:info" size={22} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Boards" x={20} y={98} flex="row" w={350} h={44}>
      <Frame name="Standings" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#88EDC0" size={16} weight="bold" lineHeight={21}>Standings</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC0" rounded={2} />
      </Frame>
      <Frame name="Leagues" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Leagues</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC000" rounded={2} />
      </Frame>
    </Frame>
    <Frame name="Area" x={20} y={146} flex="row" w={350} h={44} items="center" p={4} bg="#1A2036E6" rounded={14}>
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={15} weight="bold" lineHeight={20}>National</Text>
      </Frame>
    </Frame>
    <Frame name="Board" x={20} y={196} flex="col" gap={1}>
      <Frame name="Area picker" flex="row" gap={5} items="center">
        <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Maribor</Text>
        <Icon name="lucide:chevron-down" size={18} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={13} weight={600} lineHeight={17}>Round 3 of 8</Text>
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>Cancelled</Text>
    </Frame>
    <Frame name="Activity filter" x={222} y={198} flex="row" w={148} h={44} gap={7} justify="center" items="center" bg="#1A2036E6" rounded={22}>
      <Icon name="lucide:footprints" size={17} color="#F9FAFF" />
      <Text color="#F9FAFF" weight="bold" lineHeight={18}>All activities</Text>
      <Icon name="lucide:chevron-down" size={15} color="#F9FAFF" />
    </Frame>
    <Frame name="Line" y={566} flex="row" w={390} h={29} justify="center">
      <Text color="#F9FAFF" size={22} weight={800} lineHeight={29}>Round cancelled</Text>
    </Frame>
    <Frame name="Line" y={608} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>This round has no final places or rewards.</Text>
    </Frame>
    <Frame name="Line" y={629} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>You can still see earlier seasons.</Text>
    </Frame>
    <Frame name="Season history" x={20} y={690} flex="row" w={350} h={52} justify="between" items="center">
      <Frame name="Label" flex="row" gap={16} items="center">
        <Icon name="lucide:history" size={22} color="#C6DEFF" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Season history</Text>
      </Frame>
      <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="17 · Can’t refresh" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
    <Rectangle name="The summit" x={-1} y={-2} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "a35fee87f8ab22a3282d49c60b0a04cfb1a5d703"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={366} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Frontier</Text>
      </Frame>
      <Frame name="Actions" flex="row">
        <Frame name="Refresh" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:rotate-cw" size={22} color="#F9FAFF" />
        </Frame>
        <Frame name="Rules" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:info" size={22} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Boards" x={20} y={98} flex="row" w={350} h={44}>
      <Frame name="Standings" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#88EDC0" size={16} weight="bold" lineHeight={21}>Standings</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC0" rounded={2} />
      </Frame>
      <Frame name="Leagues" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Leagues</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC000" rounded={2} />
      </Frame>
    </Frame>
    <Frame name="Area" x={20} y={146} flex="row" w={350} h={44} items="center" p={4} bg="#1A2036E6" rounded={14}>
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={15} weight="bold" lineHeight={20}>National</Text>
      </Frame>
    </Frame>
    <Frame name="Board" x={20} y={196} flex="col" gap={1}>
      <Frame name="Area picker" flex="row" gap={5} items="center">
        <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Maribor</Text>
        <Icon name="lucide:chevron-down" size={18} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={13} weight={600} lineHeight={17}>Round 3 of 8</Text>
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>Offline</Text>
    </Frame>
    <Frame name="Activity filter" x={222} y={198} flex="row" w={148} h={44} gap={7} justify="center" items="center" bg="#1A2036E6" rounded={22}>
      <Icon name="lucide:footprints" size={17} color="#F9FAFF" />
      <Text color="#F9FAFF" weight="bold" lineHeight={18}>All activities</Text>
      <Icon name="lucide:chevron-down" size={15} color="#F9FAFF" />
    </Frame>
    <Frame name="Line" y={566} flex="row" w={390} h={29} justify="center">
      <Text color="#F9FAFF" size={22} weight={800} lineHeight={29}>Can’t refresh standings</Text>
    </Frame>
    <Frame name="Line" y={608} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>Check your connection and try again.</Text>
    </Frame>
    <Frame name="Try again" x={20} y={660} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#4A5C92" rounded={14}>
      <Icon name="lucide:rotate-cw" size={20} color="#F9FAFF" />
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Try again</Text>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="18 · Loading" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
    <Rectangle name="The summit" x={-1} y={-2} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "38a244611a25e633b360f589eab1970f2186f1aa"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={366} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Frontier</Text>
      </Frame>
      <Frame name="Actions" flex="row">
        <Frame name="Refresh" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:rotate-cw" size={22} color="#F9FAFF" />
        </Frame>
        <Frame name="Rules" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:info" size={22} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Boards" x={20} y={98} flex="row" w={350} h={44}>
      <Frame name="Standings" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#88EDC0" size={16} weight="bold" lineHeight={21}>Standings</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC0" rounded={2} />
      </Frame>
      <Frame name="Leagues" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Leagues</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC000" rounded={2} />
      </Frame>
    </Frame>
    <Frame name="Area" x={20} y={146} flex="row" w={350} h={44} items="center" p={4} bg="#1A2036E6" rounded={14}>
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={15} weight="bold" lineHeight={20}>National</Text>
      </Frame>
    </Frame>
    <Frame name="Line" y={560} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>Loading standings…</Text>
    </Frame>
    <Rectangle name="Loading face" x={32} y={602} w={40} h={40} bg="#35406B" rounded={20} />
    <Rectangle name="Loading name" x={90} y={614} w={130} h={16} bg="#35406B" rounded={8} />
    <Rectangle name="Loading points" x={290} y={614} w={72} h={16} bg="#35406B" rounded={8} />
    <Rectangle name="Loading face" x={32} y={664} w={40} h={40} bg="#35406B" rounded={20} />
    <Rectangle name="Loading name" x={90} y={676} w={130} h={16} bg="#35406B" rounded={8} />
    <Rectangle name="Loading points" x={290} y={676} w={72} h={16} bg="#35406B" rounded={8} />
    <Rectangle name="Loading face" x={32} y={726} w={40} h={40} bg="#35406B" rounded={20} />
    <Rectangle name="Loading name" x={90} y={738} w={130} h={16} bg="#35406B" rounded={8} />
    <Rectangle name="Loading points" x={290} y={738} w={72} h={16} bg="#35406B" rounded={8} />
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="19 · In another country" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
    <Rectangle name="The next range" x={-1} y={-2} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "89d45e3b3963cc630ac1500532d8dca6ce935688"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={366} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Frontier</Text>
      </Frame>
      <Frame name="Actions" flex="row">
        <Frame name="Refresh" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:rotate-cw" size={22} color="#F9FAFF" />
        </Frame>
        <Frame name="Rules" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:info" size={22} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Boards" x={20} y={98} flex="row" w={350} h={44}>
      <Frame name="Standings" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#88EDC0" size={16} weight="bold" lineHeight={21}>Standings</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC0" rounded={2} />
      </Frame>
      <Frame name="Leagues" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Leagues</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC000" rounded={2} />
      </Frame>
    </Frame>
    <Frame name="Area" x={20} y={146} flex="row" w={350} h={44} items="center" p={4} bg="#1A2036E6" rounded={14}>
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={15} weight="bold" lineHeight={20}>National</Text>
      </Frame>
    </Frame>
    <Frame name="Travel notice" x={20} y={202} flex="row" w={350} h={66} gap={14} items="center" py={0} px={16} bg="#2E3963" rounded={14}>
      <Icon name="lucide:map-pin" size={22} color="#C6DEFF" />
      <Frame name="Text" flex="col" gap={2}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>You’re in Croatia now</Text>
        <Text color="#C6D3EE" size={13} weight={600} lineHeight={17}>Maribor stays saved for Slovenia.</Text>
      </Frame>
    </Frame>
    <Rectangle name="Shadow" x={153} y={408} w={84} h={20} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "c70874ccd1fd7f1afd643d7882c7311e9a3ae8f5"
      }
    ]} />
    <Rectangle name="You" x={153} y={316} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Frame name="Title" y={470} flex="row" w={390} h={49} justify="center">
      <Text color="#F9FAFF" size={38} font="Pixelify Sans" weight={600}>Croatia</Text>
    </Frame>
    <Frame name="Line" y={532} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>Standings aren’t available here yet.</Text>
    </Frame>
    <Frame name="Line" y={553} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>Your captures still count on your map.</Text>
    </Frame>
    <Frame name="Browse Slovenia" x={20} y={604} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#4A5C92" rounded={14}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Browse Slovenia</Text>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="20 · No municipality yet" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
    <Rectangle name="The foot of the mountain" x={-1} y={-2} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "922b77b04800da7aa2400f35649f5723f9802323"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={366} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Frontier</Text>
      </Frame>
      <Frame name="Actions" flex="row">
        <Frame name="Refresh" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:rotate-cw" size={22} color="#F9FAFF" />
        </Frame>
        <Frame name="Rules" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:info" size={22} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Boards" x={20} y={98} flex="row" w={350} h={44}>
      <Frame name="Standings" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#88EDC0" size={16} weight="bold" lineHeight={21}>Standings</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC0" rounded={2} />
      </Frame>
      <Frame name="Leagues" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Leagues</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC000" rounded={2} />
      </Frame>
    </Frame>
    <Frame name="Area" x={20} y={146} flex="row" w={350} h={44} items="center" p={4} bg="#1A2036E6" rounded={14}>
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={15} weight="bold" lineHeight={20}>National</Text>
      </Frame>
    </Frame>
    <Rectangle name="Shadow" x={130} y={408} w={84} h={20} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "c70874ccd1fd7f1afd643d7882c7311e9a3ae8f5"
      }
    ]} />
    <Rectangle name="You" x={130} y={316} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Frame name="Line" y={474} flex="row" w={390} h={29} justify="center">
      <Text color="#F9FAFF" size={22} weight={800} lineHeight={29}>Choose your municipality</Text>
    </Frame>
    <Frame name="Line" y={516} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>Your Local board opens there.</Text>
    </Frame>
    <Frame name="Line" y={537} flex="row" w={390} h={20} justify="center">
      <Text color="#C6D3EE" size={15} weight={600} lineHeight={20}>Browsing never moves your points.</Text>
    </Frame>
    <Frame name="Choose municipality" x={20} y={588} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:map-pin" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Choose municipality</Text>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
</Frame>