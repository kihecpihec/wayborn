<Frame name="B · Level, records and achievements" y={1000} flex="row" gap={60}>
  <Frame name="09 · Level" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Level trail" x={-1} w={392} h={344} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ff87205e4b92c6945965e6ce6d2fb96106f57c9b"
      }
    ]} />
    <Frame name="Post 19" x={19} y={197} flex="row" w={64} h={38} justify="center" items="center">
      <Text color="#33191F" size={22} weight={800} lineHeight={29}>19</Text>
    </Frame>
    <Frame name="Post 20" x={303} y={165} flex="row" w={64} h={38} justify="center" items="center">
      <Text color="#33191F" size={22} weight={800} lineHeight={29}>20</Text>
    </Frame>
    <Rectangle name="Your character" x={180} y={180} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Frame name="Header" x={12} y={54} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Level 19</Text>
      </Frame>
      <Frame name="Help" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
        <Icon name="lucide:circle-help" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Line" y={346} flex="row" w={390} h={39} justify="center">
      <Text color="#FFCE51" size={30} weight={800} lineHeight={39}>18,360 XP</Text>
    </Frame>
    <Frame name="Line" y={388} flex="row" w={390} h={20} justify="center">
      <Text color="#E3C4C0" size={15} weight={600} lineHeight={20}>Confirmed</Text>
    </Frame>
    <Rectangle name="Track" x={20} y={422} w={350} h={9} bg="#5A3A4A" rounded={4} />
    <Rectangle name="Progress" x={20} y={422} w={213.5} h={9} bg="#FFCE51" rounded={4} />
    <Frame name="Line" y={442} flex="row" w={390} h={21} justify="center">
      <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>640 XP to level 20</Text>
    </Frame>
    <Frame name="Ridgeline jacket" x={20} y={480} flex="row" w={350} h={72} justify="between" items="center" py={0} px={14} bg="#472D3E" rounded={16}>
      <Frame name="Reward" flex="row" gap={10} items="center">
        <Rectangle name="Outfit" w={63} h={63} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "88ed6b4a8a12f3bbbbf28259a52d6d00f8b4dc3b"
          }
        ]} />
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Ridgeline jacket</Text>
          <Text color="#E3C4C0" weight={600} lineHeight={18}>Level 20  ·  Outfit</Text>
        </Frame>
      </Frame>
      <Frame name="Coins" flex="row" gap={6} items="center">
        <Text color="#FFCE51" weight={800} lineHeight={18}>+5 coins</Text>
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Reward roadmap" x={20} y={566} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:map" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Reward roadmap</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={55} y={615} w={315} h={1} bg="#5A3A4A" />
    <Frame name="Past rewards" x={20} y={617} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:history" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Past rewards</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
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
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="10 · Reward roadmap" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Reward road" x={-1} w={392} h={848} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "c0cc9d3d7aaa238d3932cd1729525ac758a4b8b2"
      }
    ]} />
    <Frame name="Field satchel" y={166} w={390} h={68}>
      <Rectangle name="Reward" x={21.5} y={8.5} w={51} h={51} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "b2e33713a89dfe5ff5f9a9f624646fff2c3bc235"
        }
      ]} />
      <Frame name="Plate" x={112} y={4} flex="row" w={262} h={60} justify="between" items="center" py={0} px={14} bg="#33202E" rounded={14}>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Field satchel</Text>
          <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Level 5  ·  1,000 XP</Text>
        </Frame>
        <Frame name="State" flex="row" gap={5} items="center">
          <Text color="#88EDC0" size={13} weight={800} lineHeight={17}>Owned</Text>
          <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Ranger coat" y={242} w={390} h={68}>
      <Rectangle name="Reward" x={44.5} y={11.5} w={45} h={45} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "b55fe5cdbb00d685ef0dcc4ae2016389689fe45d"
        }
      ]} />
      <Frame name="Plate" x={112} y={4} flex="row" w={262} h={60} justify="between" items="center" py={0} px={14} bg="#33202E" rounded={14}>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Ranger coat</Text>
          <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Level 10  ·  4,500 XP</Text>
        </Frame>
        <Frame name="State" flex="row" gap={5} items="center">
          <Text color="#88EDC0" size={13} weight={800} lineHeight={17}>Owned</Text>
          <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Ridgeline hat" y={318} w={390} h={68}>
      <Rectangle name="Reward" x={15.5} y={2.5} w={63} h={63} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "d5597113d870f097a50417343b98e1f63904ea3b"
        }
      ]} />
      <Frame name="Plate" x={112} y={4} flex="row" w={262} h={60} justify="between" items="center" py={0} px={14} bg="#33202E" rounded={14}>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Ridgeline hat</Text>
          <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Level 15  ·  10,500 XP</Text>
        </Frame>
        <Frame name="State" flex="row" gap={5} items="center">
          <Text color="#88EDC0" size={13} weight={800} lineHeight={17}>Owned</Text>
          <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Ridgeline jacket" y={394} w={390} h={68}>
      <Rectangle name="Reward" x={35.5} y={2.5} w={63} h={63} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "88ed6b4a8a12f3bbbbf28259a52d6d00f8b4dc3b"
        }
      ]} />
      <Frame name="Plate" x={112} y={4} flex="row" w={262} h={60} justify="between" items="center" py={0} px={14} bg="#6A4258" rounded={14}>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Ridgeline jacket</Text>
          <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Level 20  ·  19,000 XP</Text>
        </Frame>
        <Frame name="State" flex="row" gap={5} items="center">
          <Text color="#FFCE51" size={13} weight={800} lineHeight={17}>Next</Text>
          <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Ridgeline pack" y={470} w={390} h={68}>
      <Rectangle name="Reward" x={21.5} y={8.5} w={51} h={51} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "1380bcf9218880f559c4a4e50279bfd0d798be38"
        }
      ]} />
      <Frame name="Plate" x={112} y={4} flex="row" w={262} h={60} justify="between" items="center" py={0} px={14} bg="#33202E" rounded={14}>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Ridgeline pack</Text>
          <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Level 25  ·  30,000 XP</Text>
        </Frame>
        <Frame name="State" flex="row" gap={5} items="center">
          <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Surveyor visor" y={546} w={390} h={68}>
      <Rectangle name="Reward" x={35.5} y={2.5} w={63} h={63} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "5fa53d0e0a4a7297b1d3c480ebd34a30012748fc"
        }
      ]} />
      <Frame name="Plate" x={112} y={4} flex="row" w={262} h={60} justify="between" items="center" py={0} px={14} bg="#33202E" rounded={14}>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Surveyor visor</Text>
          <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Level 30  ·  43,500 XP</Text>
        </Frame>
        <Frame name="State" flex="row" gap={5} items="center">
          <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Surveyor vest" y={622} w={390} h={68}>
      <Rectangle name="Reward" x={15.5} y={2.5} w={63} h={63} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "a29d09cabc9a1a516e1021a0c14379dba1565e47"
        }
      ]} />
      <Frame name="Plate" x={112} y={4} flex="row" w={262} h={60} justify="between" items="center" py={0} px={14} bg="#33202E" rounded={14}>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Surveyor vest</Text>
          <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Level 40  ·  78,000 XP</Text>
        </Frame>
        <Frame name="State" flex="row" gap={5} items="center">
          <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Coin rewards" x={112} y={696} flex="row" w={262} h={48} justify="between" items="center" py={0} px={14} bg="#33202E" rounded={14}>
      <Frame name="Label" flex="row" gap={10} items="center">
        <Rectangle name="Coin" w={22} h={22} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
          }
        ]} />
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Coin rewards</Text>
      </Frame>
      <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
    </Frame>
    <Frame name="Header" x={12} y={54} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Reward roadmap</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={108} flex="row" w={350} h={44} items="center" p={3} bg="#33202E" rounded={14}>
      <Frame name="Levels 1–40" flex="row" w={172} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Levels 1–40</Text>
      </Frame>
      <Frame name="Level 41+" flex="row" w={172} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Level 41+</Text>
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
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="11 · Level 20 reward" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Your tent" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ad60bf7d580112c5e40278ba67429bc19f630e12"
      }
    ]} />
    <Rectangle name="Trail jacket" x={21} y={230} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "75ccaf4238122b86fa840005f1b72497d5402a68"
      }
    ]} />
    <Rectangle name="Ranger coat" x={77} y={230} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b55fe5cdbb00d685ef0dcc4ae2016389689fe45d"
      }
    ]} />
    <Rectangle name="Your character in the jacket" x={157} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e45ba3982707222fcaa5e5925b96e5c98e4a833a"
      }
    ]} />
    <Frame name="Header" x={12} y={54} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Level 20 reward</Text>
      </Frame>
    </Frame>
    <Frame name="Title" y={436} flex="row" w={390} h={39} justify="center">
      <Text color="#F9FAFF" size={30} font="Pixelify Sans" weight={600}>Ridgeline jacket</Text>
    </Frame>
    <Frame name="Line" y={484} flex="row" w={390} h={20} justify="center">
      <Text color="#E3C4C0" size={15} weight={600} lineHeight={20}>Level 20  ·  19,000 XP</Text>
    </Frame>
    <Frame name="Outfit unlocked" x={20} y={536} flex="row" w={350} h={76} justify="between" items="center" py={0} px={14} bg="#472D3E" rounded={16}>
      <Frame name="Reward" flex="row" gap={10} items="center">
        <Rectangle name="Outfit" w={63} h={63} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "88ed6b4a8a12f3bbbbf28259a52d6d00f8b4dc3b"
          }
        ]} />
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Outfit unlocked</Text>
          <Text color="#E3C4C0" weight={600} lineHeight={18}>In your collection</Text>
        </Frame>
      </Frame>
      <Frame name="State" flex="row" gap={6} items="center">
        <Text color="#88EDC0" weight={800} lineHeight={18}>Owned</Text>
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Try it on" x={20} y={676} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:shirt" size={20} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Try it on</Text>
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
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="12 · No saved progress" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Trail at night" x={-1} w={392} h={344} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "c8d6ed0d6d15f69e31f1a423968ea99b5379143e"
      }
    ]} />
    <Frame name="Offline" x={159} y={300} flex="row" w={72} h={72} justify="center" items="center" bg="#472D3E" rounded={36}>
      <Icon name="lucide:cloud-off" size={32} color="#FFD9B0" />
    </Frame>
    <Frame name="Header" x={12} y={54} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Level progress</Text>
      </Frame>
    </Frame>
    <Frame name="Title" y={398} flex="row" w={390} h={36} justify="center">
      <Text color="#F9FAFF" size={28} font="Pixelify Sans" weight={600}>No saved progress</Text>
    </Frame>
    <Frame name="Line" y={448} flex="row" w={390} h={20} justify="center">
      <Text color="#E3C4C0" size={15} weight={600} lineHeight={20}>Connect to check your level and rewards.</Text>
    </Frame>
    <Frame name="Try again" x={20} y={500} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:refresh-cw" size={20} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Try again</Text>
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
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="13 · Records" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Field notebook" y={-1} w={390} h={846} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "62b0e62f81e503c344556f92ff2e653e9d961baf"
      }
    ]} />
    <Frame name="Icon plates" x={41} y={492} flex="col" h={148} w={40} gap={14}>
      <Rectangle name="Plate" w={40} h={40} bg="#472D3E" rounded={10} />
      <Rectangle name="Plate" w={40} h={40} bg="#472D3E" rounded={10} />
      <Rectangle name="Plate" w={40} h={40} bg="#472D3E" rounded={10} />
    </Frame>
    <Frame name="Header" x={12} y={54} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Statistics</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={44} items="center" p={3} bg="#33202E" rounded={14}>
      <Frame name="Records" flex="row" w={172} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Records</Text>
      </Frame>
      <Frame name="Achievements" flex="row" w={172} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Achievements</Text>
      </Frame>
    </Frame>
    <Frame name="Line" y={208} flex="row" w={390} h={47} justify="center">
      <Text color="#33191F" size={36} weight={800} lineHeight={47}>84.6 km</Text>
    </Frame>
    <Frame name="Line" y={258} flex="row" w={390} h={20} justify="center">
      <Text color="#694743" size={15} weight={600} lineHeight={20}>Confirmed distance</Text>
    </Frame>
    <Frame name="Longest adventure" x={44} y={296} flex="row" w={296} h={40} justify="between" items="center">
      <Text color="#694743" size={15} weight={600} lineHeight={20}>Longest adventure</Text>
      <Text color="#33191F" size={15} weight={800} lineHeight={20}>7.2 km</Text>
    </Frame>
    <Rectangle name="Rule" x={44} y={337} w={296} h={1} bg="#33191F33" />
    <Frame name="Explored, lifetime" x={44} y={342} flex="row" w={296} h={40} justify="between" items="center">
      <Text color="#694743" size={15} weight={600} lineHeight={20}>Explored, lifetime</Text>
      <Text color="#33191F" size={15} weight={800} lineHeight={20}>12.6 ha</Text>
    </Frame>
    <Rectangle name="Rule" x={44} y={383} w={296} h={1} bg="#33191F33" />
    <Frame name="Territory held now" x={44} y={388} flex="row" w={296} h={40} justify="between" items="center">
      <Text color="#694743" size={15} weight={600} lineHeight={20}>Territory held now</Text>
      <Text color="#33191F" size={15} weight={800} lineHeight={20}>3.2 ha</Text>
    </Frame>
    <Rectangle name="Rule" x={44} y={429} w={296} h={1} bg="#33191F33" />
    <Text x={44} y={452} color="#33191F" size={19} weight={800} lineHeight={25}>48 adventures</Text>
    <Frame name="Walk" x={44} y={488} flex="row" w={296} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={13} items="center">
        <Rectangle name="Icon" w={34} h={34} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Text color="#33191F" size={16} weight={800} lineHeight={21}>Walk  ·  42</Text>
      </Frame>
      <Text color="#33191F" size={15} weight={800} lineHeight={20}>42.2 km</Text>
    </Frame>
    <Frame name="Run" x={44} y={542} flex="row" w={296} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={13} items="center">
        <Rectangle name="Icon" w={34} h={34} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "ff1b872750e065564a13b821b95367eb78705288"
          }
        ]} />
        <Text color="#33191F" size={16} weight={800} lineHeight={21}>Run  ·  5</Text>
      </Frame>
      <Text color="#33191F" size={15} weight={800} lineHeight={20}>30.4 km</Text>
    </Frame>
    <Frame name="Cycle" x={44} y={596} flex="row" w={296} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={13} items="center">
        <Rectangle name="Icon" w={34} h={34} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "a1476d84d3b2b4c811f257c7a6102703a93dfc9d"
          }
        ]} />
        <Text color="#33191F" size={16} weight={800} lineHeight={21}>Cycle  ·  1</Text>
      </Frame>
      <Text color="#33191F" size={15} weight={800} lineHeight={20}>12 km</Text>
    </Frame>
    <Rectangle name="Rule" x={44} y={539} w={296} h={1} bg="#33191F33" />
    <Rectangle name="Rule" x={44} y={593} w={296} h={1} bg="#33191F33" />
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
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="14 · Achievements" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Trophy cabinet" x={-1} w={392} h={448} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "aed7b82595d14791255559213217f50a4937783f"
      }
    ]} />
    <Frame name="Header" x={12} y={54} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Statistics</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={100} flex="row" w={350} h={44} items="center" p={3} bg="#33202E" rounded={14}>
      <Frame name="Records" flex="row" w={172} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Records</Text>
      </Frame>
      <Frame name="Achievements" flex="row" w={172} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Achievements</Text>
      </Frame>
    </Frame>
    <Frame name="In progress" x={20} y={458} flex="row" w={350} h={28} justify="between" items="center">
      <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>In progress</Text>
      <Text color="#88EDC0" weight="bold" lineHeight={18}>8 of 12 unlocked</Text>
    </Frame>
    <Frame name="Hundred kilometres" x={20} y={496} flex="row" w={350} h={42} justify="between">
      <Frame name="Text" flex="col" gap={1}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Hundred kilometres</Text>
        <Text color="#E3C4C0" weight={600} lineHeight={18}>84.6 / 100 km  ·  Bedroll</Text>
      </Frame>
      <Text color="#FFCE51" weight={800} lineHeight={18}>+80 coins</Text>
    </Frame>
    <Rectangle name="Track" x={20} y={546} w={350} h={7} bg="#5A3A4A" rounded={4} />
    <Rectangle name="Progress" x={20} y={546} w={296.09999999999997} h={7} bg="#FFCE51" rounded={4} />
    <Frame name="Veteran" x={20} y={574} flex="row" w={350} h={42} justify="between">
      <Frame name="Text" flex="col" gap={1}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Veteran</Text>
        <Text color="#E3C4C0" weight={600} lineHeight={18}>48 / 50 adventures</Text>
      </Frame>
      <Text color="#FFCE51" weight={800} lineHeight={18}>+100 coins</Text>
    </Frame>
    <Rectangle name="Track" x={20} y={624} w={350} h={7} bg="#5A3A4A" rounded={4} />
    <Rectangle name="Progress" x={20} y={624} w={336} h={7} bg="#FFCE51" rounded={4} />
    <Frame name="Trailblazer" x={20} y={652} flex="row" w={350} h={42} justify="between">
      <Frame name="Text" flex="col" gap={1}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Trailblazer</Text>
        <Text color="#E3C4C0" weight={600} lineHeight={18}>640 / 1,000 places  ·  Ranger hat</Text>
      </Frame>
      <Text color="#FFCE51" weight={800} lineHeight={18}>+40 coins</Text>
    </Frame>
    <Rectangle name="Track" x={20} y={702} w={350} h={7} bg="#5A3A4A" rounded={4} />
    <Rectangle name="Progress" x={20} y={702} w={224} h={7} bg="#FFCE51" rounded={4} />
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
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="15 · First achievements" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Trophy cabinet" x={-1} w={392} h={448} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "db829c8e222a1b98880d751f998af4ff61a8e23f"
      }
    ]} />
    <Frame name="Header" x={12} y={54} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Statistics</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={100} flex="row" w={350} h={44} items="center" p={3} bg="#33202E" rounded={14}>
      <Frame name="Records" flex="row" w={172} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Records</Text>
      </Frame>
      <Frame name="Achievements" flex="row" w={172} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Achievements</Text>
      </Frame>
    </Frame>
    <Frame name="In progress" x={20} y={458} flex="row" w={350} h={28} justify="between" items="center">
      <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>In progress</Text>
      <Text color="#88EDC0" weight="bold" lineHeight={18}>0 of 12 unlocked</Text>
    </Frame>
    <Frame name="First steps" x={20} y={496} flex="row" w={350} h={42} justify="between">
      <Frame name="Text" flex="col" gap={1}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>First steps</Text>
        <Text color="#E3C4C0" weight={600} lineHeight={18}>0 / 1 adventures</Text>
      </Frame>
      <Text color="#FFCE51" weight={800} lineHeight={18}>+10 coins</Text>
    </Frame>
    <Rectangle name="Track" x={20} y={546} w={350} h={7} bg="#5A3A4A" rounded={4} />
    <Frame name="Regular" x={20} y={574} flex="row" w={350} h={42} justify="between">
      <Frame name="Text" flex="col" gap={1}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Regular</Text>
        <Text color="#E3C4C0" weight={600} lineHeight={18}>0 / 10 adventures</Text>
      </Frame>
      <Text color="#FFCE51" weight={800} lineHeight={18}>+30 coins</Text>
    </Frame>
    <Rectangle name="Track" x={20} y={624} w={350} h={7} bg="#5A3A4A" rounded={4} />
    <Frame name="Trailblazer" x={20} y={652} flex="row" w={350} h={42} justify="between">
      <Frame name="Text" flex="col" gap={1}>
        <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Trailblazer</Text>
        <Text color="#E3C4C0" weight={600} lineHeight={18}>0 / 1,000 places  ·  Ranger hat</Text>
      </Frame>
      <Text color="#FFCE51" weight={800} lineHeight={18}>+40 coins</Text>
    </Frame>
    <Rectangle name="Track" x={20} y={702} w={350} h={7} bg="#5A3A4A" rounded={4} />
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
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
</Frame>