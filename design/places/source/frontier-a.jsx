<Frame name="A · Standings" flex="row" gap={60}>
  <Frame name="01 · Maribor" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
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
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>6d 4h left</Text>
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
    <Frame name="Your place" x={16} y={546} w={358} h={76} bg="#88EDC0" rounded={14}>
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
        <Text color="#141821" weight={600} lineHeight={18}>5 pts to take 3rd</Text>
      </Frame>
      <Frame name="Points" x={250} y={12} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>62</Text>
        <Text color="#141821" weight={800} lineHeight={18}>pts</Text>
      </Frame>
      <Rectangle name="Track" x={14} y={62} w={330} h={6} bg="#5FBF94" rounded={3} />
      <Rectangle name="Progress" x={14} y={62} w={305.25} h={6} bg="#141821" rounded={3} />
    </Frame>
    <Frame name="Nika" x={16} y={626} w={358} h={56}>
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
    <Frame name="Jan" x={16} y={682} w={358} h={56}>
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
    <Frame name="Eva" x={16} y={738} w={358} h={56}>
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
  <Frame name="02 · Slovenia" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
    <Rectangle name="The summit" x={-1} y={-2} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "58e69df378bf05e0a25fb35ea3a6ed99f08de51c"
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
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={15} weight="bold" lineHeight={20}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>National</Text>
      </Frame>
    </Frame>
    <Frame name="Board" x={20} y={196} flex="col" gap={1}>
      <Frame name="Area picker" flex="row" gap={5} items="center">
        <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Slovenia</Text>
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
        <Text color="#F9FAFF" weight="bold" lineHeight={18}>388 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 1" x={137} y={402} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFCE51" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>1</Text>
      </Frame>
      <Frame name="Plate" flex="col" items="center" pt={4}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Maja</Text>
        <Text color="#F9FAFF" weight="bold" lineHeight={18}>412 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 3" x={261} y={454} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFA579" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>3</Text>
      </Frame>
      <Frame name="Plate" flex="col" items="center" pt={4}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Tine</Text>
        <Text color="#F9FAFF" weight="bold" lineHeight={18}>351 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Your place" x={16} y={546} w={358} h={76} bg="#88EDC0" rounded={14}>
      <Frame name="Rank" x={8} y={9} flex="row" w={42} h={46} justify="center" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>27</Text>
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
        <Text color="#141821" weight={600} lineHeight={18}>2 pts to take 26th</Text>
      </Frame>
      <Frame name="Points" x={250} y={12} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>162</Text>
        <Text color="#141821" weight={800} lineHeight={18}>pts</Text>
      </Frame>
      <Rectangle name="Track" x={14} y={62} w={330} h={6} bg="#5FBF94" rounded={3} />
      <Rectangle name="Progress" x={14} y={62} w={326.04} h={6} bg="#141821" rounded={3} />
    </Frame>
    <Frame name="Nika" x={16} y={626} w={358} h={56}>
      <Frame name="Rank" x={2} flex="row" w={42} h={52} justify="center" items="center">
        <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>25</Text>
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
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>164 pts</Text>
          <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Jan" x={16} y={682} w={358} h={56}>
      <Frame name="Rank" x={2} flex="row" w={42} h={52} justify="center" items="center">
        <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>26</Text>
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
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>163 pts</Text>
          <Rectangle name="No profile" w={18} h={18} bg="#FFFFFF00" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Eva" x={16} y={738} w={358} h={56}>
      <Frame name="Rank" x={2} flex="row" w={42} h={52} justify="center" items="center">
        <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>28</Text>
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
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>159 pts</Text>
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
  <Frame name="03 · On the podium" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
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
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>6d 4h left</Text>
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
    <Rectangle name="You" x={277} y={332} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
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
        <Text color="#88EDC0" size={16} weight={800} lineHeight={21}>You</Text>
        <Text color="#F9FAFF" weight="bold" lineHeight={18}>67 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Your place" x={16} y={546} w={358} h={76} bg="#88EDC0" rounded={14}>
      <Frame name="Rank" x={8} y={9} flex="row" w={42} h={46} justify="center" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>3</Text>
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
        <Text color="#141821" weight={600} lineHeight={18}>5 pts to take 2nd</Text>
      </Frame>
      <Frame name="Points" x={250} y={12} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>67</Text>
        <Text color="#141821" weight={800} lineHeight={18}>pts</Text>
      </Frame>
      <Rectangle name="Track" x={14} y={62} w={330} h={6} bg="#5FBF94" rounded={3} />
      <Rectangle name="Progress" x={14} y={62} w={306.90000000000003} h={6} bg="#141821" rounded={3} />
    </Frame>
    <Frame name="Tine" x={16} y={626} w={358} h={56}>
      <Frame name="Rank" x={2} flex="row" w={42} h={52} justify="center" items="center">
        <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>4</Text>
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
          imageHash: "9d5fec8411bcb35a776c5d2f2b283a742790929b"
        }
      ]} />
      <Frame name="Line" x={114} flex="row" w={244} h={52} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Tine</Text>
        <Frame name="Points" flex="row" gap={8} items="center">
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>66 pts</Text>
          <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Nika" x={16} y={682} w={358} h={56}>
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
    <Frame name="Jan" x={16} y={738} w={358} h={56}>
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
  <Frame name="04 · You lead" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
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
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>6d 4h left</Text>
    </Frame>
    <Frame name="Activity filter" x={222} y={198} flex="row" w={148} h={44} gap={7} justify="center" items="center" bg="#1A2036E6" rounded={22}>
      <Icon name="lucide:footprints" size={17} color="#F9FAFF" />
      <Text color="#F9FAFF" weight="bold" lineHeight={18}>All activities</Text>
      <Icon name="lucide:chevron-down" size={15} color="#F9FAFF" />
    </Frame>
    <Rectangle name="Maja" x={29} y={308} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "9faa7d2438d1153a9ab28871c76831b4a63aa39b"
      }
    ]} />
    <Rectangle name="You" x={153} y={268} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Luka" x={277} y={332} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "df2ea5f6d093c7694f28bdd59f4cdfc9eca2029c"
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
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Maja</Text>
        <Text color="#F9FAFF" weight="bold" lineHeight={18}>84 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 1" x={137} y={402} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFCE51" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>1</Text>
      </Frame>
      <Frame name="Plate" flex="col" items="center" pt={4}>
        <Text color="#88EDC0" size={16} weight={800} lineHeight={21}>You</Text>
        <Text color="#F9FAFF" weight="bold" lineHeight={18}>85 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 3" x={261} y={454} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFA579" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>3</Text>
      </Frame>
      <Frame name="Plate" flex="col" items="center" pt={4}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Luka</Text>
        <Text color="#F9FAFF" weight="bold" lineHeight={18}>71 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Your place" x={16} y={546} w={358} h={66} bg="#88EDC0" rounded={14}>
      <Frame name="Rank" x={8} y={9} flex="row" w={42} h={46} justify="center" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>1</Text>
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
        <Text color="#141821" weight={600} lineHeight={18}>You lead</Text>
      </Frame>
      <Frame name="Points" x={250} y={12} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>85</Text>
        <Text color="#141821" weight={800} lineHeight={18}>pts</Text>
      </Frame>
    </Frame>
    <Frame name="Tine" x={16} y={616} w={358} h={56}>
      <Frame name="Rank" x={2} flex="row" w={42} h={52} justify="center" items="center">
        <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>4</Text>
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
          imageHash: "9d5fec8411bcb35a776c5d2f2b283a742790929b"
        }
      ]} />
      <Frame name="Line" x={114} flex="row" w={244} h={52} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Tine</Text>
        <Frame name="Points" flex="row" gap={8} items="center">
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>66 pts</Text>
          <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Nika" x={16} y={672} w={358} h={56}>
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
    <Frame name="Jan" x={16} y={728} w={358} h={56}>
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
  <Frame name="05 · Equal points" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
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
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>6d 4h left</Text>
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
    <Frame name="Your place" x={16} y={546} w={358} h={76} bg="#88EDC0" rounded={14}>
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
        <Text color="#141821" weight={600} lineHeight={18}>1 pt to take 3rd</Text>
      </Frame>
      <Frame name="Points" x={250} y={12} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>66</Text>
        <Text color="#141821" weight={800} lineHeight={18}>pts</Text>
      </Frame>
      <Rectangle name="Track" x={14} y={62} w={330} h={6} bg="#5FBF94" rounded={3} />
      <Rectangle name="Progress" x={14} y={62} w={325.05} h={6} bg="#141821" rounded={3} />
    </Frame>
    <Text x={30} y={632} color="#FFCE51" weight="bold" lineHeight={18}>Tine reached 66 points first.</Text>
    <Frame name="Nika" x={16} y={658} w={358} h={56}>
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
    <Frame name="Jan" x={16} y={714} w={358} h={56}>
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
  <Frame name="06 · Choosing an activity" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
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
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>6d 4h left</Text>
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
    <Frame name="Your place" x={16} y={546} w={358} h={76} bg="#88EDC0" rounded={14}>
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
        <Text color="#141821" weight={600} lineHeight={18}>5 pts to take 3rd</Text>
      </Frame>
      <Frame name="Points" x={250} y={12} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>62</Text>
        <Text color="#141821" weight={800} lineHeight={18}>pts</Text>
      </Frame>
      <Rectangle name="Track" x={14} y={62} w={330} h={6} bg="#5FBF94" rounded={3} />
      <Rectangle name="Progress" x={14} y={62} w={305.25} h={6} bg="#141821" rounded={3} />
    </Frame>
    <Frame name="Nika" x={16} y={626} w={358} h={56}>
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
    <Frame name="Jan" x={16} y={682} w={358} h={56}>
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
    <Frame name="Eva" x={16} y={738} w={358} h={56}>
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
    <Rectangle name="Dimmed page" w={390} h={844} bg="#0D1226" opacity={0.6} />
    <Frame name="Activity filter" x={222} y={198} flex="row" w={148} h={44} gap={7} justify="center" items="center" bg="#1A2036E6" rounded={22}>
      <Icon name="lucide:footprints" size={17} color="#F9FAFF" />
      <Text color="#F9FAFF" weight="bold" lineHeight={18}>All activities</Text>
      <Icon name="lucide:chevron-down" size={15} color="#F9FAFF" />
    </Frame>
    <Frame name="Activity menu" x={166} y={250} flex="col" h={216} w={204} p={8} bg="#2A3358" rounded={18}>
      <Frame name="All activities" flex="row" w={188} h={50} justify="between" items="center" py={0} px={12}>
        <Frame name="Label" flex="row" gap={12} items="center">
          <Icon name="lucide:layers" size={22} color="#88EDC0" />
          <Text color="#88EDC0" size={16} weight="bold" lineHeight={21}>All activities</Text>
        </Frame>
        <Icon name="lucide:check" size={20} color="#88EDC0" />
      </Frame>
      <Frame name="Walk" flex="row" w={188} h={50} justify="between" items="center" py={0} px={12}>
        <Frame name="Label" flex="row" gap={12} items="center">
          <Icon name="ph:person-simple-walk-bold" size={22} color="#C6D3EE" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Walk</Text>
        </Frame>
      </Frame>
      <Frame name="Run" flex="row" w={188} h={50} justify="between" items="center" py={0} px={12}>
        <Frame name="Label" flex="row" gap={12} items="center">
          <Icon name="ph:person-simple-run-bold" size={22} color="#C6D3EE" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Run</Text>
        </Frame>
      </Frame>
      <Frame name="Cycle" flex="row" w={188} h={50} justify="between" items="center" py={0} px={12}>
        <Frame name="Label" flex="row" gap={12} items="center">
          <Icon name="ph:person-simple-bike-bold" size={22} color="#C6D3EE" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Cycle</Text>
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
  <Frame name="07 · Not placed yet" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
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
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>6d 4h left</Text>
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
    <Frame name="Your place" x={16} y={546} w={358} h={76} bg="#88EDC0" rounded={14}>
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
        <Text color="#141821" weight={600} lineHeight={18}>4 cells to qualify</Text>
      </Frame>
      <Frame name="Points" x={250} y={12} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>6</Text>
        <Text color="#141821" weight={800} lineHeight={18}>pts</Text>
      </Frame>
      <Rectangle name="Track" x={14} y={62} w={330} h={6} bg="#5FBF94" rounded={3} />
      <Rectangle name="Progress" x={14} y={62} w={198} h={6} bg="#141821" rounded={3} />
    </Frame>
    <Frame name="Nika" x={16} y={626} w={358} h={56}>
      <Frame name="Rank" x={2} flex="row" w={42} h={52} justify="center" items="center">
        <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>4</Text>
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
    <Frame name="Jan" x={16} y={682} w={358} h={56}>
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
    <Frame name="Eva" x={16} y={738} w={358} h={56}>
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
  <Frame name="08 · Hidden from this board" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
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
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>6d 4h left</Text>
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
    <Frame name="Your place" x={16} y={546} w={358} h={66} bg="#88EDC0" rounded={14}>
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
        <Text color="#141821" weight={600} lineHeight={18}>Private place</Text>
      </Frame>
      <Frame name="Points" x={250} y={12} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>62</Text>
        <Text color="#141821" weight={800} lineHeight={18}>pts</Text>
      </Frame>
    </Frame>
    <Frame name="Visibility" x={20} y={616} flex="row" w={350} h={44} justify="between" items="center">
      <Frame name="Label" flex="row" gap={8} items="center">
        <Icon name="lucide:eye-off" size={18} color="#C6D3EE" />
        <Text color="#C6D3EE" weight={600} lineHeight={18}>Hidden from Local</Text>
      </Frame>
      <Text color="#FFCE51" weight="bold" lineHeight={18}>Change in Settings</Text>
    </Frame>
    <Frame name="Nika" x={16} y={662} w={358} h={56}>
      <Frame name="Rank" x={2} flex="row" w={42} h={52} justify="center" items="center">
        <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>4</Text>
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
    <Frame name="Jan" x={16} y={718} w={358} h={56}>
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
  <Frame name="09 · During an adventure" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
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
      <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>6d 4h left</Text>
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
    <Frame name="Your place" x={16} y={546} w={358} h={76} bg="#88EDC0" rounded={14}>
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
        <Text color="#141821" weight={600} lineHeight={18}>5 pts to take 3rd</Text>
      </Frame>
      <Frame name="Points" x={250} y={12} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={26} weight={900} lineHeight={34}>62</Text>
        <Text color="#141821" weight={800} lineHeight={18}>pts</Text>
      </Frame>
      <Rectangle name="Track" x={14} y={62} w={330} h={6} bg="#5FBF94" rounded={3} />
      <Rectangle name="Progress" x={14} y={62} w={305.25} h={6} bg="#141821" rounded={3} />
    </Frame>
    <Frame name="Nika" x={16} y={626} w={358} h={56}>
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
    <Frame name="Jan" x={16} y={682} w={358} h={56}>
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
    <Frame name="Recording" x={12} y={758} flex="row" w={366} h={58} justify="between" items="center" py={0} px={16} bg="#3B5272" rounded={16}>
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:activity" size={22} color="#88EDC0" />
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Recording  ·  Walk</Text>
          <Text color="#D6E1F0" size={13} weight={600} lineHeight={17}>2.10 km  ·  24:08</Text>
        </Frame>
      </Frame>
      <Text color="#88EDC0" size={15} weight={800} lineHeight={20}>Return</Text>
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
  <Frame name="10 · Large text" w={390} h={844} bg="#202745" rounded={44} overflow="hidden">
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
        <Text color="#F9FAFF" size={29} weight={800} lineHeight={38}>Frontier</Text>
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
        <Text color="#88EDC0" size={19} weight="bold" lineHeight={25}>Standings</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC0" rounded={2} />
      </Frame>
      <Frame name="Leagues" flex="col" h={44} w={175} gap={5} justify="center" items="center">
        <Text color="#F9FAFF" size={19} weight="bold" lineHeight={25}>Leagues</Text>
        <Rectangle name="Underline" w={86} h={3} bg="#88EDC000" rounded={2} />
      </Frame>
    </Frame>
    <Frame name="Area" x={20} y={146} flex="row" w={350} h={44} items="center" p={4} bg="#1A2036E6" rounded={14}>
      <Frame name="Local" flex="row" w={171} h={36} justify="center" items="center" bg="#4A5C92" rounded={11}>
        <Text color="#F9FAFF" size={19} weight="bold" lineHeight={25}>Local</Text>
      </Frame>
      <Frame name="National" flex="row" w={171} h={36} justify="center" items="center" bg="#1A203600" rounded={11}>
        <Text color="#C6D3EE" size={19} weight="bold" lineHeight={25}>National</Text>
      </Frame>
    </Frame>
    <Frame name="Board" x={20} y={196} flex="col" gap={1}>
      <Frame name="Area picker" flex="row" gap={5} items="center">
        <Text color="#F9FAFF" size={25} weight={800} lineHeight={33}>Maribor</Text>
        <Icon name="lucide:chevron-down" size={18} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Round 3 of 8</Text>
      <Text color="#FFCE51" size={16} weight="bold" lineHeight={21}>6d 4h left</Text>
    </Frame>
    <Frame name="Activity filter" x={196} y={198} flex="row" w={174} h={44} gap={7} justify="center" items="center" bg="#1A2036E6" rounded={22}>
      <Icon name="lucide:footprints" size={17} color="#F9FAFF" />
      <Text color="#F9FAFF" size={17} weight="bold" lineHeight={22}>All activities</Text>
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
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>Luka</Text>
        <Text color="#F9FAFF" size={17} weight="bold" lineHeight={22}>71 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 1" x={137} y={402} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFCE51" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>1</Text>
      </Frame>
      <Frame name="Plate" flex="col" items="center" pt={4}>
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>Maja</Text>
        <Text color="#F9FAFF" size={17} weight="bold" lineHeight={22}>84 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Podium 3" x={261} y={454} flex="col" h={82} w={116} items="center">
      <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFA579" rounded={8}>
        <Text color="#141821" size={18} weight={900} lineHeight={23}>3</Text>
      </Frame>
      <Frame name="Plate" flex="col" items="center" pt={4}>
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>Tine</Text>
        <Text color="#F9FAFF" size={17} weight="bold" lineHeight={22}>66 pts</Text>
      </Frame>
    </Frame>
    <Frame name="Your place" x={16} y={546} w={358} h={96} bg="#88EDC0" rounded={14}>
      <Frame name="Rank" x={8} y={16} flex="row" w={42} h={46} justify="center" items="center">
        <Text color="#141821" size={30} weight={900} lineHeight={39}>4</Text>
      </Frame>
      <Rectangle name="You" x={54} y={14} w={40} h={46} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9a537b9c1f67cfb3d3443a1c9eef465683b390ee"
        }
      ]} />
      <Frame name="Text" x={106} y={12} flex="col" gap={1}>
        <Text color="#141821" size={20} weight={800} lineHeight={26}>Trailkeeper</Text>
        <Text color="#141821" size={17} weight={600} lineHeight={22}>5 pts to take 3rd</Text>
      </Frame>
      <Frame name="Points" x={250} y={16} flex="row" w={94} h={42} gap={4} justify="end" items="center">
        <Text color="#141821" size={30} weight={900} lineHeight={39}>62</Text>
        <Text color="#141821" size={17} weight={800} lineHeight={22}>pts</Text>
      </Frame>
      <Rectangle name="Track" x={14} y={80} w={330} h={6} bg="#5FBF94" rounded={3} />
      <Rectangle name="Progress" x={14} y={80} w={305.25} h={6} bg="#141821" rounded={3} />
    </Frame>
    <Frame name="Nika" x={16} y={650} w={358} h={66}>
      <Frame name="Rank" x={2} flex="row" w={42} h={62} justify="center" items="center">
        <Text color="#C6D3EE" size={20} weight={800} lineHeight={26}>5</Text>
      </Frame>
      <Rectangle name="Ledge" x={47} y={58} w={54} h={4} bg="#EEF4FF" />
      <Rectangle name="Rule" x={101} y={59} w={257} h={1} bg="#46548A" />
      <Rectangle name="Climber" x={54} y={12} w={40} h={46} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "aacddb202ed60d28eea8ab4888f5c1da04ce68cf"
        }
      ]} />
      <Frame name="Line" x={114} flex="row" w={244} h={62} justify="between" items="center">
        <Text color="#F9FAFF" size={20} weight="bold" lineHeight={26}>Nika</Text>
        <Frame name="Points" flex="row" gap={8} items="center">
          <Text color="#F9FAFF" size={20} weight="bold" lineHeight={26}>58 pts</Text>
          <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Jan" x={16} y={718} w={358} h={66}>
      <Frame name="Rank" x={2} flex="row" w={42} h={62} justify="center" items="center">
        <Text color="#C6D3EE" size={20} weight={800} lineHeight={26}>6</Text>
      </Frame>
      <Rectangle name="Ledge" x={47} y={58} w={54} h={4} bg="#EEF4FF" />
      <Rectangle name="Rule" x={101} y={59} w={257} h={1} bg="#46548A" />
      <Rectangle name="Climber" x={54} y={12} w={40} h={46} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "4493aa984c01cd0443f147dd1b2547393b6e3218"
        }
      ]} />
      <Frame name="Line" x={114} flex="row" w={244} h={62} justify="between" items="center">
        <Text color="#F9FAFF" size={20} weight="bold" lineHeight={26}>Jan</Text>
        <Frame name="Points" flex="row" gap={8} items="center">
          <Text color="#F9FAFF" size={20} weight="bold" lineHeight={26}>54 pts</Text>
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
</Frame>