<Frame name="Shop · Coins and earned gear" y={1000} flex="row" w={3090} h={844} gap={60}>
  <Frame name="21 · Coins" w={390} h={844} bg="#123238" rounded={44} overflow="hidden">
    <Rectangle name="The coin box" x={-1} w={392} h={320} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "5d6c33925dd958f6c1c0223e80e2d42687fdfe7a"
      }
    ]} />
    <Rectangle name="The old trader" x={276} y={128} w={96} h={112} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e67c045ca9c3116a2245baf67ad7e635643ec429"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Coins</Text>
      </Frame>
    </Frame>
    <Frame name="Your coins" y={322} flex="row" w={390} h={56} gap={12} justify="center" items="center">
      <Rectangle name="Coin" w={40} h={40} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#FFCE51" size={44} font="Pixelify Sans" weight={600}>410</Text>
    </Frame>
    <Frame name="Today" x={20} y={390} w={350} h={24}>
      <Text color="#F9FAFF" size={18} weight={800} lineHeight={23}>Today</Text>
    </Frame>
    <Frame name="Level 20" x={20} y={416} w={350} h={44}>
      <Frame name="Entry" flex="row" w={350} h={43} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Level 20</Text>
        <Text color="#88EDC0" size={16} weight={800} lineHeight={21}>+5</Text>
      </Frame>
      <Rectangle name="Rule" y={43} w={350} h={1} bg="#2E5D62" />
    </Frame>
    <Frame name="Daily distance" x={20} y={460} w={350} h={44}>
      <Frame name="Entry" flex="row" w={350} h={43} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Daily distance</Text>
        <Text color="#88EDC0" size={16} weight={800} lineHeight={21}>+10</Text>
      </Frame>
      <Rectangle name="Rule" y={43} w={350} h={1} bg="#2E5D62" />
    </Frame>
    <Frame name="Earlier" x={20} y={522} w={350} h={24}>
      <Text color="#F9FAFF" size={18} weight={800} lineHeight={23}>Earlier</Text>
    </Frame>
    <Frame name="Straw hat" x={20} y={548} w={350} h={44}>
      <Frame name="Entry" flex="row" w={350} h={43} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Straw hat</Text>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>−90</Text>
      </Frame>
      <Rectangle name="Rule" y={43} w={350} h={1} bg="#2E5D62" />
    </Frame>
    <Frame name="Level 19" x={20} y={592} w={350} h={44}>
      <Frame name="Entry" flex="row" w={350} h={43} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Level 19</Text>
        <Text color="#88EDC0" size={16} weight={800} lineHeight={21}>+5</Text>
      </Frame>
      <Rectangle name="Rule" y={43} w={350} h={1} bg="#2E5D62" />
    </Frame>
    <Frame name="Line" y={656} flex="row" w={390} h={21} justify="center">
      <Text color="#FFCE51" size={16} weight="bold" lineHeight={21}>Show older</Text>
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
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold" lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="22 · No coins yet" w={390} h={844} bg="#123238" rounded={44} overflow="hidden">
    <Rectangle name="The coin box" x={-1} w={392} h={320} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "21a9cac81ce13dea02432bf04fdf9a540678041b"
      }
    ]} />
    <Rectangle name="The old trader" x={276} y={128} w={96} h={112} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "a4bb5aadeb45f1fe497ab510f9021a452b93b992"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Coins</Text>
      </Frame>
    </Frame>
    <Frame name="Your coins" y={322} flex="row" w={390} h={56} gap={12} justify="center" items="center">
      <Rectangle name="Coin" w={40} h={40} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#FFCE51" size={44} font="Pixelify Sans" weight={600}>0</Text>
    </Frame>
    <Frame name="Line" y={398} flex="row" w={390} h={26} justify="center">
      <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>No coins yet</Text>
    </Frame>
    <Frame name="Line" y={432} flex="row" w={390} h={20} justify="center">
      <Text color="#C6E0DE" size={15} weight={600} lineHeight={20}>Finish goals and achievements</Text>
    </Frame>
    <Frame name="Line" y={452} flex="row" w={390} h={20} justify="center">
      <Text color="#C6E0DE" size={15} weight={600} lineHeight={20}>to earn them.</Text>
    </Frame>
    <Frame name="Earn coins with goals" x={20} y={496} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:flag" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Earn coins with goals</Text>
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
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold" lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="23 · Can’t load coins" w={390} h={844} bg="#123238" rounded={44} overflow="hidden">
    <Rectangle name="The coin box" x={-1} w={392} h={320} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "5d6c33925dd958f6c1c0223e80e2d42687fdfe7a"
      }
    ]} />
    <Rectangle name="The old trader" x={276} y={128} w={96} h={112} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e67c045ca9c3116a2245baf67ad7e635643ec429"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Coins</Text>
      </Frame>
    </Frame>
    <Frame name="Your coins" y={322} flex="row" w={390} h={56} gap={12} justify="center" items="center">
      <Rectangle name="Coin" w={40} h={40} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#FFCE51" size={44} font="Pixelify Sans" weight={600}>410</Text>
    </Frame>
    <Frame name="Line" y={398} flex="row" w={390} h={26} justify="center">
      <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>Can’t reach Wayborn</Text>
    </Frame>
    <Frame name="Line" y={432} flex="row" w={390} h={20} justify="center">
      <Text color="#C6E0DE" size={15} weight={600} lineHeight={20}>Your coins are safe.</Text>
    </Frame>
    <Frame name="Try again" x={20} y={476} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#3A6E72" rounded={14}>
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
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold" lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="24 · Loading coins" w={390} h={844} bg="#123238" rounded={44} overflow="hidden">
    <Rectangle name="The coin box" x={-1} w={392} h={320} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "5d6c33925dd958f6c1c0223e80e2d42687fdfe7a"
      }
    ]} />
    <Rectangle name="The old trader" x={276} y={128} w={96} h={112} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e67c045ca9c3116a2245baf67ad7e635643ec429"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Coins</Text>
      </Frame>
    </Frame>
    <Frame name="Your coins" y={322} flex="row" w={390} h={56} gap={12} justify="center" items="center">
      <Rectangle name="Coin" w={40} h={40} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#FFCE51" size={44} font="Pixelify Sans" weight={600}>410</Text>
    </Frame>
    <Frame name="Line" y={392} flex="row" w={390} h={20} justify="center">
      <Text color="#C6E0DE" size={15} weight={600} lineHeight={20}>Loading…</Text>
    </Frame>
    <Rectangle name="Entry loading" x={20} y={430} w={150} h={14} bg="#1F4A50" rounded={7} />
    <Rectangle name="Amount loading" x={330} y={430} w={40} h={14} bg="#1F4A50" rounded={7} />
    <Rectangle name="Entry loading" x={20} y={478} w={150} h={14} bg="#1F4A50" rounded={7} />
    <Rectangle name="Amount loading" x={330} y={478} w={40} h={14} bg="#1F4A50" rounded={7} />
    <Rectangle name="Entry loading" x={20} y={526} w={150} h={14} bg="#1F4A50" rounded={7} />
    <Rectangle name="Amount loading" x={330} y={526} w={40} h={14} bg="#1F4A50" rounded={7} />
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold" lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="25 · Before level 20" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Your tent" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "082cbc045cfb1177280149c799a88ae64bcb8947"
      }
    ]} />
    <Rectangle name="Reflection" x={48} y={252} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e45ba3982707222fcaa5e5925b96e5c98e4a833a"
      }
    ]} opacity={0.55} />
    <Rectangle name="You, trying it on" x={157} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e45ba3982707222fcaa5e5925b96e5c98e4a833a"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Ridgeline jacket</Text>
      </Frame>
    </Frame>
    <Frame name="Item" x={20} y={440} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="What" flex="row" gap={12} items="center">
        <Frame name="On the map" flex="row" w={48} h={48} justify="center" items="center" bg="#5C8F5A" rounded={12}>
          <Rectangle name="You on the map" w={36} h={42} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "c1131d52479586016abac6623d724e06a352acc5"
            }
          ]} />
        </Frame>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>On the map</Text>
          <Text color="#E3C4C0" weight={600} lineHeight={18}>Outfit  ·  Level 20</Text>
        </Frame>
      </Frame>
      <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Locked</Text>
    </Frame>
    <Rectangle name="Rule" x={20} y={502} w={350} h={1} bg="#5A3A4A" />
    <Frame name="Description" x={20} y={518} flex="col" h={46} w={350}>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Pine green shell with a bright orange</Text>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>neckerchief.</Text>
    </Frame>
    <Frame name="Reach level 20" x={20} y={684} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#472D3E" rounded={14}>
      <Icon name="lucide:lock" size={20} color="#F9FAFF" />
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Reach level 20</Text>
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
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold" lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="26 · Earned gear" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Your tent" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "082cbc045cfb1177280149c799a88ae64bcb8947"
      }
    ]} />
    <Rectangle name="Reflection" x={48} y={252} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e45ba3982707222fcaa5e5925b96e5c98e4a833a"
      }
    ]} opacity={0.55} />
    <Rectangle name="You, trying it on" x={157} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e45ba3982707222fcaa5e5925b96e5c98e4a833a"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Ridgeline jacket</Text>
      </Frame>
    </Frame>
    <Frame name="Item" x={20} y={440} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="What" flex="row" gap={12} items="center">
        <Frame name="On the map" flex="row" w={48} h={48} justify="center" items="center" bg="#5C8F5A" rounded={12}>
          <Rectangle name="You on the map" w={36} h={42} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "c1131d52479586016abac6623d724e06a352acc5"
            }
          ]} />
        </Frame>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>On the map</Text>
          <Text color="#E3C4C0" weight={600} lineHeight={18}>Outfit  ·  Level 20</Text>
        </Frame>
      </Frame>
      <Text color="#88EDC0" size={15} weight="bold" lineHeight={20}>Owned</Text>
    </Frame>
    <Rectangle name="Rule" x={20} y={502} w={350} h={1} bg="#5A3A4A" />
    <Frame name="Description" x={20} y={518} flex="col" h={46} w={350}>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Pine green shell with a bright orange</Text>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>neckerchief.</Text>
    </Frame>
    <Frame name="Wear it now" x={20} y={684} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:shirt" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Wear it now</Text>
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
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold" lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="27 · Signature gear" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Your tent" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "082cbc045cfb1177280149c799a88ae64bcb8947"
      }
    ]} />
    <Rectangle name="Reflection" x={48} y={252} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "97846c0f9eaa749dd625c369e7c94311f5653b67"
      }
    ]} opacity={0.55} />
    <Rectangle name="You, trying it on" x={157} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "97846c0f9eaa749dd625c369e7c94311f5653b67"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Meridian mantle</Text>
      </Frame>
    </Frame>
    <Frame name="Item" x={20} y={440} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="What" flex="row" gap={12} items="center">
        <Frame name="On the map" flex="row" w={48} h={48} justify="center" items="center" bg="#5C8F5A" rounded={12}>
          <Rectangle name="You on the map" w={36} h={42} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "69813a691df22e4c8744e20e98c9f62fd112ac74"
            }
          ]} />
        </Frame>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>On the map</Text>
          <Text color="#E3C4C0" weight={600} lineHeight={18}>Signature  ·  Loopkeeper</Text>
        </Frame>
      </Frame>
      <Text color="#88EDC0" size={15} weight="bold" lineHeight={20}>Owned</Text>
    </Frame>
    <Rectangle name="Rule" x={20} y={502} w={350} h={1} bg="#5A3A4A" />
    <Frame name="Description" x={20} y={518} flex="col" h={46} w={350}>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Gold compass rose on a midnight</Text>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>blue mantle.</Text>
    </Frame>
    <Frame name="Colors and entrance" x={20} y={584} w={350} h={48}>
      <Frame name="Label" flex="row" h={48} gap={14} items="center">
        <Icon name="lucide:sparkles" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Colors and entrance</Text>
      </Frame>
      <Frame name="Value" x={200} flex="row" w={150} h={48} gap={8} justify="end" items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Wear it now" x={20} y={684} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:shirt" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Wear it now</Text>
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
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold" lineHeight={16}>Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold" lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
</Frame>