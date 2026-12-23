<Frame name="Around your camp" y={2000} flex="row" gap={60}>
  <Frame name="Customize · Inside your tent" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Tent scene" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "a0935383e3bdf68455780c4676375bd971098a7d"
      }
    ]} />
    <Rectangle name="Trail jacket on the rail" x={21} y={230} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "75ccaf4238122b86fa840005f1b72497d5402a68"
      }
    ]} />
    <Rectangle name="Ranger coat on the rail" x={77} y={230} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b55fe5cdbb00d685ef0dcc4ae2016389689fe45d"
      }
    ]} />
    <Rectangle name="You" x={157} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e45ba3982707222fcaa5e5925b96e5c98e4a833a"
      }
    ]} />
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Back and title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Customize</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={100} flex="row" w={350} h={44} items="center" p={3} bg="#33202E" rounded={14}>
      <Frame name="Appearance" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Appearance</Text>
      </Frame>
      <Frame name="Equipment" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Equipment</Text>
      </Frame>
      <Frame name="Backdrops" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Backdrops</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={422} flex="row" w={350} h={44} items="center" p={3} bg="#472D3E" rounded={14}>
      <Frame name="Head" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#472D3E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Head</Text>
      </Frame>
      <Frame name="Outfit" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Outfit</Text>
      </Frame>
      <Frame name="Pack" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#472D3E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Pack</Text>
      </Frame>
    </Frame>
    <Frame name="Trail jacket" x={20} y={476} w={110} h={118}>
      <Frame name="Tile" flex="row" w={110} h={90} justify="center" items="center" bg="#472D3E" rounded={12}>
        <Rectangle name="Item" w={60} h={60} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "75ccaf4238122b86fa840005f1b72497d5402a68"
          }
        ]} />
      </Frame>
      <Frame name="Name" y={96} flex="row" w={110} h={20} justify="center">
        <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Trail jacket</Text>
      </Frame>
    </Frame>
    <Frame name="Ranger coat" x={140} y={476} w={110} h={118}>
      <Frame name="Tile" flex="row" w={110} h={90} justify="center" items="center" bg="#472D3E" rounded={12}>
        <Rectangle name="Item" w={60} h={60} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b55fe5cdbb00d685ef0dcc4ae2016389689fe45d"
          }
        ]} />
      </Frame>
      <Frame name="Name" y={96} flex="row" w={110} h={20} justify="center">
        <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Ranger coat</Text>
      </Frame>
    </Frame>
    <Frame name="Ridgeline jacket" x={260} y={476} w={110} h={118}>
      <Frame name="Tile" flex="row" w={110} h={90} justify="center" items="center" bg="#6A4258" rounded={12}>
        <Rectangle name="Item" w={84} h={84} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "88ed6b4a8a12f3bbbbf28259a52d6d00f8b4dc3b"
          }
        ]} />
      </Frame>
      <Icon name="lucide:circle-check" size={20} color="#FFCE51" />
      <Frame name="Name" y={96} flex="row" w={110} h={20} justify="center">
        <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>Ridgeline jacket</Text>
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={20} y={606} w={350} h={1} bg="#5A3A4A" />
    <Frame name="Shop" x={20} y={612} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:store" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Shop</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Save appearance" x={20} y={680} flex="row" w={244} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:check" size={20} color="#141821" />
      <Text color="#141821" size={16} weight="bold" lineHeight={21}>Save appearance</Text>
    </Frame>
    <Frame name="Reset" x={274} y={680} flex="row" w={96} h={50} gap={10} justify="center" items="center" bg="#472D3E" rounded={14}>
      <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Reset</Text>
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
  <Frame name="Achievements · The trophy cabinet" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Cabinet scene" x={-1} w={392} h={448} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "46adc3d9ebe2a0f1ef4a713a9a05d8de9c29efb9"
      }
    ]} />
    <Rectangle name="First steps" x={33} y={184} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "fbc65c14b2fcff79788a2f3576c6632cf8b5b1a7"
      }
    ]} />
    <Rectangle name="Calendar" x={121} y={188} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f2c6c7c0b02c5f938c96d099a88ac8ac16d73da8"
      }
    ]} />
    <Rectangle name="Compass" x={209} y={180} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "960f6c3ed4cd001701b9a2f84e60a6760fe47059"
      }
    ]} />
    <Rectangle name="Loop" x={297} y={184} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "9d9d793fc8da7b16405928472ec24c37b2a8b5c7"
      }
    ]} />
    <Rectangle name="Loopkeeper" x={33} y={264} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Pathfinder" x={121} y={264} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Wayfarer" x={209} y={268} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "630e48366d28019426ab55b1888d5f2ab9ff63bc"
      }
    ]} />
    <Rectangle name="Triple compass" x={297} y={268} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2c6e9953965544cc1989a5d9984e152752cd0e65"
      }
    ]} />
    <Rectangle name="Locked: Hundred kilometres" x={23} y={328} w={80} h={80} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cbce7d4ec1a3512172d1411fde528c3a55a0ed85"
      }
    ]} />
    <Rectangle name="Locked: Veteran" x={121} y={356} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "d335d6e85c4604f040647e3b88c4bc7c793f9ef1"
      }
    ]} />
    <Rectangle name="Locked: Trailblazer" x={197} y={348} w={84} h={84} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "78123eff75c5d1f9aedec73f67a285ee006c88e4"
      }
    ]} />
    <Rectangle name="Locked" x={297} y={352} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e82509273e363765c2da351ee0958287c8b26d86"
      }
    ]} />
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Back and title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Statistics</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={98} flex="row" w={350} h={44} items="center" p={3} bg="#2A1826" rounded={14}>
      <Frame name="Records" flex="row" w={172} h={38} justify="center" items="center" bg="#2A1826" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Records</Text>
      </Frame>
      <Frame name="Achievements" flex="row" w={172} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Achievements</Text>
      </Frame>
    </Frame>
    <Frame name="Heading" x={20} y={454} flex="row" w={350} h={26} justify="between" items="center">
      <Text color="#F9FAFF" size={18} weight={800} lineHeight={23}>In progress</Text>
      <Text color="#88EDC0" weight="bold" lineHeight={18}>8 of 12 unlocked</Text>
    </Frame>
    <Frame name="Hundred kilometres" x={20} y={492} w={350} h={74}>
      <Frame name="Line" flex="row" w={350} h={24} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Hundred kilometres</Text>
        <Text color="#FFCE51" weight="bold" lineHeight={18}>+80 coins</Text>
      </Frame>
      <Text y={25} color="#E3C4C0" weight={600} lineHeight={18}>84.6 / 100 km  ·  Bedroll</Text>
      <Rectangle name="Track" y={52} w={350} h={7} bg="#5A3A4A" rounded={4} />
      <Rectangle name="Progress" y={52} w={296.09999999999997} h={7} bg="#FFCE51" rounded={4} />
    </Frame>
    <Frame name="Veteran" x={20} y={576} w={350} h={74}>
      <Frame name="Line" flex="row" w={350} h={24} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Veteran</Text>
        <Text color="#FFCE51" weight="bold" lineHeight={18}>+100 coins</Text>
      </Frame>
      <Text y={25} color="#E3C4C0" weight={600} lineHeight={18}>48 / 50 adventures</Text>
      <Rectangle name="Track" y={52} w={350} h={7} bg="#5A3A4A" rounded={4} />
      <Rectangle name="Progress" y={52} w={336} h={7} bg="#FFCE51" rounded={4} />
    </Frame>
    <Frame name="Trailblazer" x={20} y={660} w={350} h={74}>
      <Frame name="Line" flex="row" w={350} h={24} justify="between" items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Trailblazer</Text>
        <Text color="#FFCE51" weight="bold" lineHeight={18}>+40 coins</Text>
      </Frame>
      <Text y={25} color="#E3C4C0" weight={600} lineHeight={18}>640 / 1,000 places  ·  Ranger hat</Text>
      <Rectangle name="Track" y={52} w={350} h={7} bg="#5A3A4A" rounded={4} />
      <Rectangle name="Progress" y={52} w={224} h={7} bg="#FFCE51" rounded={4} />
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
  <Frame name="Unicorn · The meadow" w={390} h={844} bg="#17352F" rounded={44} overflow="hidden">
    <Rectangle name="Meadow scene" w={390} h={420} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "d6ef635021913107ccaeea33c44e6e2a09f4773a"
      }
    ]} />
    <Rectangle name="Unicorn" x={113} y={252} w={140} h={135} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "4d568e2b42e3179d52badd23dd821b61be210e7d"
      }
    ]} />
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Back and title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Unicorn</Text>
      </Frame>
    </Frame>
    <Frame name="With you" x={20} y={422} flex="col" w={350} gap={3} items="center">
      <Text color="#88EDC0" size={16} weight={800} lineHeight={21}>With you</Text>
      <Text color="#CFE6DA" weight={600} lineHeight={18}>Go on adventures together and its reach</Text>
      <Text color="#CFE6DA" weight={600} lineHeight={18}>grows, up to 30 m.</Text>
    </Frame>
    <Frame name="Reach" x={20} y={496} flex="row" w={350} h={22} justify="between" items="center">
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Reach 23 m</Text>
      <Text color="#CFE6DA" weight={600} lineHeight={18}>14 km to 24 m</Text>
    </Frame>
    <Rectangle name="Track" x={20} y={524} w={350} h={8} bg="#2C5A4E" rounded={4} />
    <Rectangle name="Progress" x={20} y={524} w={186} h={8} bg="#FFCE51" rounded={4} />
    <Frame name="Trips left today" x={20} y={538} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:sparkles" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Trips left today</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>2 of 3</Text>
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={55} y={586} w={315} h={1} bg="#2C5A4E" />
    <Frame name="Each trip" x={20} y={587} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:timer" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Each trip</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>30 min</Text>
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={55} y={635} w={315} h={1} bg="#2C5A4E" />
    <Frame name="Unlocked" x={20} y={636} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:award" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Unlocked</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Level 5</Text>
      </Frame>
    </Frame>
    <Frame name="Go to map" x={20} y={690} flex="row" w={196} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:map" size={20} color="#141821" />
      <Text color="#141821" size={16} weight="bold" lineHeight={21}>Go to map</Text>
    </Frame>
    <Frame name="Leave at home" x={226} y={690} flex="row" w={144} h={50} gap={10} justify="center" items="center" bg="#2C5A4E" rounded={14}>
      <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Leave at home</Text>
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
  <Frame name="Player profile · Maja’s camp" w={390} h={844} bg="#2D1C30" rounded={44} overflow="hidden">
    <Rectangle name="Maja’s camp scene" x={-1} w={392} h={472} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "9f4e1ea7634d5093579b56934a4167b50179059e"
      }
    ]} />
    <Rectangle name="Trophy" x={12} y={260} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Trophy" x={74} y={260} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Trophy" x={42} y={332} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "fbc65c14b2fcff79788a2f3576c6632cf8b5b1a7"
      }
    ]} />
    <Rectangle name="Maja" x={149} y={330} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "9faa7d2438d1153a9ab28871c76831b4a63aa39b"
      }
    ]} />
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Back and title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={30} font="Pixelify Sans" weight={600} lineHeight={39}>Maja</Text>
      </Frame>
      <Frame name="More" flex="row" w={44} h={44} justify="center" items="center" bg="#2D1C30CC" rounded={22}>
        <Icon name="lucide:ellipsis" size={22} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Who" x={20} y={470} flex="row" w={350} h={44} justify="between" items="center">
      <Frame name="Guild" flex="row" gap={8} items="center">
        <Rectangle name="Heron emblem" w={27} h={32} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "f86a1948e4ad83de76fac1ceffd27ac38e06d927"
          }
        ]} />
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Heron</Text>
      </Frame>
      <Frame name="League" flex="row" gap={6} items="center">
        <Rectangle name="Silver badge" w={34} h={34} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b28ea17516c0fbf3a5204dcab2c4df4251d9bad2"
          }
        ]} />
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Silver</Text>
      </Frame>
      <Frame name="Connection" flex="row" gap={7} items="center">
        <Icon name="lucide:users" size={20} color="#88EDC0" />
        <Text color="#88EDC0" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
    </Frame>
    <Frame name="Stats" x={20} y={526} flex="row" w={350} h={46} justify="between" items="center">
      <Frame name="Level" flex="col" w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>24</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Level</Text>
      </Frame>
      <Frame name="Since" flex="col" w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>2026</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Since</Text>
      </Frame>
      <Frame name="Shared" flex="col" w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>12</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Shared</Text>
      </Frame>
    </Frame>
    <Text x={20} y={588} color="#F9FAFF" size={18} weight={800} lineHeight={23}>Shared with friends</Text>
    <Frame name="Shared walk" x={20} y={620} w={350} h={116} bg="#46304A" rounded={14}>
      <Rectangle name="Zone shape" x={14} y={10} w={154} h={96} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "7eefb92e698064cd83b82fed6586af6bdd21badf"
        }
      ]} />
      <Frame name="Text" x={184} y={32} flex="col" gap={4}>
        <Text color="#F9FAFF" size={17} weight={800} lineHeight={22}>Walk</Text>
        <Text color="#E3C4C0" weight={600} lineHeight={18}>3 ha  ·  38 min</Text>
      </Frame>
      <Icon name="lucide:chevron-right" size={20} color="#E3C4C0" />
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Activity</Text>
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
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
</Frame>