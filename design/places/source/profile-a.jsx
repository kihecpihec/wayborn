<Frame name="A · Your camp" flex="row" gap={60}>
  <Frame name="01 · Your camp" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Camp scene" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "622a0dd117e00b5e585a8ca8878da23d803add0a"
      }
    ]} />
    <Rectangle name="Honor: Loopkeeper" x={13} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Honor: Wayfarer" x={74} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "630e48366d28019426ab55b1888d5f2ab9ff63bc"
      }
    ]} />
    <Rectangle name="Honor: Pathfinder" x={13} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Honor: Triple compass" x={74} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2c6e9953965544cc1989a5d9984e152752cd0e65"
      }
    ]} />
    <Rectangle name="Your character" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Unicorn" x={241} y={276} w={112} h={108} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "4d568e2b42e3179d52badd23dd821b61be210e7d"
      }
    ]} />
    <Frame name="Tag: Unicorn" x={262} y={244} flex="row" w={98} h={30} gap={4} justify="center" items="center" bg="#33202E" rounded={15}>
      <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Comet</Text>
      <Icon name="lucide:chevron-right" size={14} color="#E3C4C0" />
    </Frame>
    <Frame name="Guild, league and specialty" x={20} y={416} flex="row" w={350} h={44} gap={7}>
      <Frame name="Heron" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Crest" w={22} h={26} fills={[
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
      <Frame name="Silver" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="League" w={30} h={30} fills={[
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
      <Frame name="Walker" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Specialty" w={26} h={26} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Walker</Text>
      </Frame>
    </Frame>
    <Frame name="Level" x={20} y={474} flex="row" w={350} h={26} justify="between" items="center">
      <Text color="#F9FAFF" size={18} weight={800} lineHeight={23}>Level 19</Text>
      <Frame name="Next" flex="row" gap={6} items="center">
        <Text color="#E3C4C0" weight={600} lineHeight={18}>640 XP to level 20</Text>
        <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Track" x={20} y={506} w={350} h={8} bg="#5A3A4A" rounded={4} />
    <Rectangle name="Progress" x={20} y={506} w={213.5} h={8} bg="#FFCE51" rounded={4} />
    <Frame name="Customize" x={20} y={526} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:shirt" size={21} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Customize</Text>
    </Frame>
    <Frame name="Totals" x={20} y={590} flex="row" w={350} h={46}>
      <Frame name="Adventures" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>48</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Adventures</Text>
      </Frame>
      <Frame name="Explored" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>12.6 ha</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Explored</Text>
      </Frame>
      <Frame name="Held now" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>3.2 ha</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Held now</Text>
      </Frame>
    </Frame>
    <Frame name={"Stats & achievements"} x={20} y={640} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:chart-no-axes-column" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>{"Stats & achievements"}</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={55} y={689} w={315} h={1} bg="#5A3A4A" />
    <Frame name="Collection" x={20} y={691} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:backpack" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Collection</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={56} flex="row" w={350} h={44} justify="between" items="center">
      <Frame name="Name" flex="row" h={44} gap={9} items="center">
        <Text color="#F9FAFF" size={27} font="Pixelify Sans" weight={600}>Trailkeeper</Text>
        <Icon name="lucide:pencil" size={17} color="#F9FAFF" />
      </Frame>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Coins" flex="row" h={44} gap={7} items="center" py={0} px={13} bg="#472D3E" rounded={22}>
          <Rectangle name="Coin" w={20} h={20} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
            }
          ]} />
          <Text color="#FFCE51" size={16} weight={800} lineHeight={21}>410</Text>
        </Frame>
        <Frame name="Settings" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
          <Icon name="lucide:settings" size={21} color="#F9FAFF" />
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
  <Frame name="02 · First day" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Camp scene" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "1bfe59a283d77aea462d11002dceff9ecdebc090"
      }
    ]} />
    <Rectangle name="Your character" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Frame name="Guild and specialty" x={20} y={416} flex="row" w={350} h={44} gap={8}>
      <Frame name="No guild" flex="row" w={171} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Icon name="lucide:shield-off" size={20} color="#E3C4C0" />
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>No guild</Text>
      </Frame>
      <Frame name="Walker" flex="row" w={171} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Specialty" w={26} h={26} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Walker</Text>
      </Frame>
    </Frame>
    <Frame name="Level" x={20} y={474} flex="row" w={350} h={26} justify="between" items="center">
      <Text color="#F9FAFF" size={18} weight={800} lineHeight={23}>Level 1</Text>
      <Frame name="Next" flex="row" gap={6} items="center">
        <Text color="#E3C4C0" weight={600} lineHeight={18}>100 XP to level 2</Text>
        <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Track" x={20} y={506} w={350} h={8} bg="#5A3A4A" rounded={4} />
    <Frame name="Customize" x={20} y={526} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:shirt" size={21} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Customize</Text>
    </Frame>
    <Frame name="Totals" x={20} y={590} flex="row" w={350} h={46}>
      <Frame name="Adventures" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>0</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Adventures</Text>
      </Frame>
      <Frame name="Explored" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>0</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Explored</Text>
      </Frame>
      <Frame name="Held now" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>0</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Held now</Text>
      </Frame>
    </Frame>
    <Frame name={"Stats & achievements"} x={20} y={640} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:chart-no-axes-column" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>{"Stats & achievements"}</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={55} y={689} w={315} h={1} bg="#5A3A4A" />
    <Frame name="Collection" x={20} y={691} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:backpack" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Collection</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={56} flex="row" w={350} h={44} justify="between" items="center">
      <Frame name="Name" flex="row" h={44} gap={9} items="center">
        <Text color="#F9FAFF" size={27} font="Pixelify Sans" weight={600}>Trailkeeper</Text>
        <Icon name="lucide:pencil" size={17} color="#F9FAFF" />
      </Frame>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Coins" flex="row" h={44} gap={7} items="center" py={0} px={13} bg="#472D3E" rounded={22}>
          <Rectangle name="Coin" w={20} h={20} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
            }
          ]} />
          <Text color="#FFCE51" size={16} weight={800} lineHeight={21}>0</Text>
        </Frame>
        <Frame name="Settings" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
          <Icon name="lucide:settings" size={21} color="#F9FAFF" />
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
  <Frame name="03 · Unicorn on a trip" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Camp scene" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "1c68f2b4f89b65a0496a834177467b0316bec31a"
      }
    ]} />
    <Rectangle name="Honor: Loopkeeper" x={13} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Honor: Wayfarer" x={74} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "630e48366d28019426ab55b1888d5f2ab9ff63bc"
      }
    ]} />
    <Rectangle name="Honor: Pathfinder" x={13} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Honor: Triple compass" x={74} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2c6e9953965544cc1989a5d9984e152752cd0e65"
      }
    ]} />
    <Rectangle name="Your character" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Frame name="Tag: On a trip  ·  18 min" x={222} y={326} flex="row" w={158} h={30} gap={4} justify="center" items="center" bg="#33202E" rounded={15}>
      <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>On a trip  ·  18 min</Text>
      <Icon name="lucide:chevron-right" size={14} color="#E3C4C0" />
    </Frame>
    <Frame name="Guild, league and specialty" x={20} y={416} flex="row" w={350} h={44} gap={7}>
      <Frame name="Heron" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Crest" w={22} h={26} fills={[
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
      <Frame name="Silver" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="League" w={30} h={30} fills={[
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
      <Frame name="Walker" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Specialty" w={26} h={26} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Walker</Text>
      </Frame>
    </Frame>
    <Frame name="Level" x={20} y={474} flex="row" w={350} h={26} justify="between" items="center">
      <Text color="#F9FAFF" size={18} weight={800} lineHeight={23}>Level 19</Text>
      <Frame name="Next" flex="row" gap={6} items="center">
        <Text color="#E3C4C0" weight={600} lineHeight={18}>640 XP to level 20</Text>
        <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Track" x={20} y={506} w={350} h={8} bg="#5A3A4A" rounded={4} />
    <Rectangle name="Progress" x={20} y={506} w={213.5} h={8} bg="#FFCE51" rounded={4} />
    <Frame name="Customize" x={20} y={526} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:shirt" size={21} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Customize</Text>
    </Frame>
    <Frame name="Totals" x={20} y={590} flex="row" w={350} h={46}>
      <Frame name="Adventures" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>48</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Adventures</Text>
      </Frame>
      <Frame name="Explored" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>12.6 ha</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Explored</Text>
      </Frame>
      <Frame name="Held now" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>3.2 ha</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Held now</Text>
      </Frame>
    </Frame>
    <Frame name={"Stats & achievements"} x={20} y={640} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:chart-no-axes-column" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>{"Stats & achievements"}</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={55} y={689} w={315} h={1} bg="#5A3A4A" />
    <Frame name="Collection" x={20} y={691} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:backpack" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Collection</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={56} flex="row" w={350} h={44} justify="between" items="center">
      <Frame name="Name" flex="row" h={44} gap={9} items="center">
        <Text color="#F9FAFF" size={27} font="Pixelify Sans" weight={600}>Trailkeeper</Text>
        <Icon name="lucide:pencil" size={17} color="#F9FAFF" />
      </Frame>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Coins" flex="row" h={44} gap={7} items="center" py={0} px={13} bg="#472D3E" rounded={22}>
          <Rectangle name="Coin" w={20} h={20} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
            }
          ]} />
          <Text color="#FFCE51" size={16} weight={800} lineHeight={21}>410</Text>
        </Frame>
        <Frame name="Settings" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
          <Icon name="lucide:settings" size={21} color="#F9FAFF" />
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
  <Frame name="04 · Another backdrop" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Camp scene" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "77705c8bae0fb39f29983f2de5e3271724da2fc4"
      }
    ]} />
    <Rectangle name="Honor: Loopkeeper" x={13} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Honor: Wayfarer" x={74} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "630e48366d28019426ab55b1888d5f2ab9ff63bc"
      }
    ]} />
    <Rectangle name="Honor: Pathfinder" x={13} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Honor: Triple compass" x={74} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2c6e9953965544cc1989a5d9984e152752cd0e65"
      }
    ]} />
    <Rectangle name="Your character" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "97846c0f9eaa749dd625c369e7c94311f5653b67"
      }
    ]} />
    <Rectangle name="Unicorn" x={241} y={276} w={112} h={108} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "4d568e2b42e3179d52badd23dd821b61be210e7d"
      }
    ]} />
    <Frame name="Tag: Unicorn" x={262} y={244} flex="row" w={98} h={30} gap={4} justify="center" items="center" bg="#33202E" rounded={15}>
      <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Comet</Text>
      <Icon name="lucide:chevron-right" size={14} color="#E3C4C0" />
    </Frame>
    <Frame name="Guild, league and specialty" x={20} y={416} flex="row" w={350} h={44} gap={7}>
      <Frame name="Heron" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Crest" w={22} h={26} fills={[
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
      <Frame name="Silver" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="League" w={30} h={30} fills={[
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
      <Frame name="Walker" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Specialty" w={26} h={26} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Walker</Text>
      </Frame>
    </Frame>
    <Frame name="Level" x={20} y={474} flex="row" w={350} h={26} justify="between" items="center">
      <Text color="#F9FAFF" size={18} weight={800} lineHeight={23}>Level 19</Text>
      <Frame name="Next" flex="row" gap={6} items="center">
        <Text color="#E3C4C0" weight={600} lineHeight={18}>640 XP to level 20</Text>
        <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Track" x={20} y={506} w={350} h={8} bg="#5A3A4A" rounded={4} />
    <Rectangle name="Progress" x={20} y={506} w={213.5} h={8} bg="#FFCE51" rounded={4} />
    <Frame name="Customize" x={20} y={526} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:shirt" size={21} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Customize</Text>
    </Frame>
    <Frame name="Totals" x={20} y={590} flex="row" w={350} h={46}>
      <Frame name="Adventures" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>48</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Adventures</Text>
      </Frame>
      <Frame name="Explored" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>12.6 ha</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Explored</Text>
      </Frame>
      <Frame name="Held now" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>3.2 ha</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Held now</Text>
      </Frame>
    </Frame>
    <Frame name={"Stats & achievements"} x={20} y={640} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:chart-no-axes-column" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>{"Stats & achievements"}</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={55} y={689} w={315} h={1} bg="#5A3A4A" />
    <Frame name="Collection" x={20} y={691} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:backpack" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Collection</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={56} flex="row" w={350} h={44} justify="between" items="center">
      <Frame name="Name" flex="row" h={44} gap={9} items="center">
        <Text color="#F9FAFF" size={27} font="Pixelify Sans" weight={600}>Trailkeeper</Text>
        <Icon name="lucide:pencil" size={17} color="#F9FAFF" />
      </Frame>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Coins" flex="row" h={44} gap={7} items="center" py={0} px={13} bg="#472D3E" rounded={22}>
          <Rectangle name="Coin" w={20} h={20} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
            }
          ]} />
          <Text color="#FFCE51" size={16} weight={800} lineHeight={21}>410</Text>
        </Frame>
        <Frame name="Settings" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
          <Icon name="lucide:settings" size={21} color="#F9FAFF" />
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
  <Frame name="05 · Waiting to sync" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Camp scene" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "622a0dd117e00b5e585a8ca8878da23d803add0a"
      }
    ]} />
    <Rectangle name="Honor: Loopkeeper" x={13} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Honor: Wayfarer" x={74} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "630e48366d28019426ab55b1888d5f2ab9ff63bc"
      }
    ]} />
    <Rectangle name="Honor: Pathfinder" x={13} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Honor: Triple compass" x={74} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2c6e9953965544cc1989a5d9984e152752cd0e65"
      }
    ]} />
    <Rectangle name="Your character" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Unicorn" x={241} y={276} w={112} h={108} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "4d568e2b42e3179d52badd23dd821b61be210e7d"
      }
    ]} />
    <Frame name="Tag: Unicorn" x={262} y={244} flex="row" w={98} h={30} gap={4} justify="center" items="center" bg="#33202E" rounded={15}>
      <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Comet</Text>
      <Icon name="lucide:chevron-right" size={14} color="#E3C4C0" />
    </Frame>
    <Frame name="Guild, league and specialty" x={20} y={416} flex="row" w={350} h={44} gap={7}>
      <Frame name="Heron" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Crest" w={22} h={26} fills={[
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
      <Frame name="Silver" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="League" w={30} h={30} fills={[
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
      <Frame name="Walker" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Specialty" w={26} h={26} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Walker</Text>
      </Frame>
    </Frame>
    <Frame name="Level" x={20} y={474} flex="row" w={350} h={26} justify="between" items="center">
      <Text color="#F9FAFF" size={18} weight={800} lineHeight={23}>Level 19</Text>
      <Frame name="Next" flex="row" gap={6} items="center">
        <Text color="#E3C4C0" weight={600} lineHeight={18}>640 XP to level 20</Text>
        <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Track" x={20} y={506} w={350} h={8} bg="#5A3A4A" rounded={4} />
    <Rectangle name="Progress" x={20} y={506} w={213.5} h={8} bg="#FFCE51" rounded={4} />
    <Rectangle name="Waiting" x={236.5} y={506} w={4} h={8} bg="#FFCE51" />
    <Rectangle name="Waiting" x={244.5} y={506} w={4} h={8} bg="#FFCE51" />
    <Rectangle name="Waiting" x={252.5} y={506} w={4} h={8} bg="#FFCE51" />
    <Rectangle name="Waiting" x={260.5} y={506} w={4} h={8} bg="#FFCE51" />
    <Frame name="Waiting to sync (2)" x={20} y={520} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:cloud-upload" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Waiting to sync (2)</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#FFCE51" weight="bold" lineHeight={18}>≈ +120 XP</Text>
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Customize" x={20} y={576} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:shirt" size={21} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Customize</Text>
    </Frame>
    <Frame name="Totals" x={20} y={640} flex="row" w={350} h={46}>
      <Frame name="Adventures" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>48</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Adventures</Text>
      </Frame>
      <Frame name="Explored" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>12.6 ha</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Explored</Text>
      </Frame>
      <Frame name="Held now" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>3.2 ha</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Held now</Text>
      </Frame>
    </Frame>
    <Frame name={"Stats & achievements"} x={20} y={692} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:chart-no-axes-column" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>{"Stats & achievements"}</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={56} flex="row" w={350} h={44} justify="between" items="center">
      <Frame name="Name" flex="row" h={44} gap={9} items="center">
        <Text color="#F9FAFF" size={27} font="Pixelify Sans" weight={600}>Trailkeeper</Text>
        <Icon name="lucide:pencil" size={17} color="#F9FAFF" />
      </Frame>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Coins" flex="row" h={44} gap={7} items="center" py={0} px={13} bg="#472D3E" rounded={22}>
          <Rectangle name="Coin" w={20} h={20} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
            }
          ]} />
          <Text color="#FFCE51" size={16} weight={800} lineHeight={21}>410</Text>
        </Frame>
        <Frame name="Settings" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
          <Icon name="lucide:settings" size={21} color="#F9FAFF" />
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
  <Frame name="06 · Waiting for a connection" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Camp scene" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "622a0dd117e00b5e585a8ca8878da23d803add0a"
      }
    ]} />
    <Rectangle name="Honor: Loopkeeper" x={13} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Honor: Wayfarer" x={74} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "630e48366d28019426ab55b1888d5f2ab9ff63bc"
      }
    ]} />
    <Rectangle name="Honor: Pathfinder" x={13} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Honor: Triple compass" x={74} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2c6e9953965544cc1989a5d9984e152752cd0e65"
      }
    ]} />
    <Rectangle name="Your character" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Unicorn" x={241} y={276} w={112} h={108} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "4d568e2b42e3179d52badd23dd821b61be210e7d"
      }
    ]} />
    <Frame name="Tag: Unicorn" x={262} y={244} flex="row" w={98} h={30} gap={4} justify="center" items="center" bg="#33202E" rounded={15}>
      <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Comet</Text>
      <Icon name="lucide:chevron-right" size={14} color="#E3C4C0" />
    </Frame>
    <Frame name="Guild, league and specialty" x={20} y={416} flex="row" w={350} h={44} gap={7}>
      <Frame name="Heron" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Crest" w={22} h={26} fills={[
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
      <Frame name="Silver" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="League" w={30} h={30} fills={[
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
      <Frame name="Walker" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Specialty" w={26} h={26} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Walker</Text>
      </Frame>
    </Frame>
    <Frame name="Message" x={20} y={474} w={350} h={104} bg="#472D3E" rounded={16}>
      <Icon name="lucide:cloud-off" size={21} color="#FFD9B0" />
      <Text x={48} y={16} color="#F9FAFF" size={16} weight={800} lineHeight={21}>Waiting for a connection</Text>
      <Text x={48} y={44} color="#E3C4C0" weight={600} lineHeight={18}>Your confirmed level and discoveries</Text>
      <Text x={48} y={64} color="#E3C4C0" weight={600} lineHeight={18}>load from Wayborn when you’re online.</Text>
    </Frame>
    <Frame name="Customize" x={20} y={592} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:shirt" size={21} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Customize</Text>
    </Frame>
    <Frame name={"Stats & achievements"} x={20} y={648} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:chart-no-axes-column" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>{"Stats & achievements"}</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={55} y={697} w={315} h={1} bg="#5A3A4A" />
    <Frame name="Collection" x={20} y={699} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:backpack" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Collection</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={56} flex="row" w={350} h={44} justify="between" items="center">
      <Frame name="Name" flex="row" h={44} gap={9} items="center">
        <Text color="#F9FAFF" size={27} font="Pixelify Sans" weight={600}>Trailkeeper</Text>
        <Icon name="lucide:pencil" size={17} color="#F9FAFF" />
      </Frame>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Coins" flex="row" h={44} gap={7} items="center" py={0} px={13} bg="#472D3E" rounded={22}>
          <Rectangle name="Coin" w={20} h={20} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
            }
          ]} />
          <Text color="#FFCE51" size={16} weight={800} lineHeight={21}>410</Text>
        </Frame>
        <Frame name="Settings" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
          <Icon name="lucide:settings" size={21} color="#F9FAFF" />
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
  <Frame name="07 · During an adventure" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Camp scene" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "622a0dd117e00b5e585a8ca8878da23d803add0a"
      }
    ]} />
    <Rectangle name="Honor: Loopkeeper" x={13} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Honor: Wayfarer" x={74} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "630e48366d28019426ab55b1888d5f2ab9ff63bc"
      }
    ]} />
    <Rectangle name="Honor: Pathfinder" x={13} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Honor: Triple compass" x={74} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2c6e9953965544cc1989a5d9984e152752cd0e65"
      }
    ]} />
    <Rectangle name="Your character" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Unicorn" x={241} y={276} w={112} h={108} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "4d568e2b42e3179d52badd23dd821b61be210e7d"
      }
    ]} />
    <Frame name="Tag: Unicorn" x={262} y={244} flex="row" w={98} h={30} gap={4} justify="center" items="center" bg="#33202E" rounded={15}>
      <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Comet</Text>
      <Icon name="lucide:chevron-right" size={14} color="#E3C4C0" />
    </Frame>
    <Frame name="Guild, league and specialty" x={20} y={416} flex="row" w={350} h={44} gap={7}>
      <Frame name="Heron" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Crest" w={22} h={26} fills={[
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
      <Frame name="Silver" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="League" w={30} h={30} fills={[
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
      <Frame name="Walker" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="Specialty" w={26} h={26} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Walker</Text>
      </Frame>
    </Frame>
    <Frame name="Level" x={20} y={474} flex="row" w={350} h={26} justify="between" items="center">
      <Text color="#F9FAFF" size={18} weight={800} lineHeight={23}>Level 19</Text>
      <Frame name="Next" flex="row" gap={6} items="center">
        <Text color="#E3C4C0" weight={600} lineHeight={18}>640 XP to level 20</Text>
        <Icon name="lucide:chevron-right" size={17} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Track" x={20} y={506} w={350} h={8} bg="#5A3A4A" rounded={4} />
    <Rectangle name="Progress" x={20} y={506} w={213.5} h={8} bg="#FFCE51" rounded={4} />
    <Frame name="Customize" x={20} y={526} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:shirt" size={21} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Customize</Text>
    </Frame>
    <Frame name="Totals" x={20} y={590} flex="row" w={350} h={46}>
      <Frame name="Adventures" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>48</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Adventures</Text>
      </Frame>
      <Frame name="Explored" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>12.6 ha</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Explored</Text>
      </Frame>
      <Frame name="Held now" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>3.2 ha</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Held now</Text>
      </Frame>
    </Frame>
    <Frame name={"Stats & achievements"} x={20} y={640} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:chart-no-axes-column" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>{"Stats & achievements"}</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Adventure banner" x={12} y={684} flex="row" w={366} h={60} justify="between" items="center" py={0} px={16} bg="#3B5272" rounded={16}>
      <Frame name="Recording" flex="row" gap={13} items="center">
        <Icon name="lucide:activity" size={22} color="#88EDC0" />
        <Frame name="Text" flex="col">
          <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Recording  ·  Walk</Text>
          <Text color="#D6E1F0" size={13} weight={600} lineHeight={17}>2.10 km  ·  24:08</Text>
        </Frame>
      </Frame>
      <Text color="#88EDC0" size={15} weight={800} lineHeight={20}>Return</Text>
    </Frame>
    <Frame name="Header" x={20} y={56} flex="row" w={350} h={44} justify="between" items="center">
      <Frame name="Name" flex="row" h={44} gap={9} items="center">
        <Text color="#F9FAFF" size={27} font="Pixelify Sans" weight={600}>Trailkeeper</Text>
        <Icon name="lucide:pencil" size={17} color="#F9FAFF" />
      </Frame>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Coins" flex="row" h={44} gap={7} items="center" py={0} px={13} bg="#472D3E" rounded={22}>
          <Rectangle name="Coin" w={20} h={20} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
            }
          ]} />
          <Text color="#FFCE51" size={16} weight={800} lineHeight={21}>410</Text>
        </Frame>
        <Frame name="Settings" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
          <Icon name="lucide:settings" size={21} color="#F9FAFF" />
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
  <Frame name="08 · Large text" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Camp scene" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "622a0dd117e00b5e585a8ca8878da23d803add0a"
      }
    ]} />
    <Rectangle name="Honor: Loopkeeper" x={13} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Honor: Wayfarer" x={74} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "630e48366d28019426ab55b1888d5f2ab9ff63bc"
      }
    ]} />
    <Rectangle name="Honor: Pathfinder" x={13} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Honor: Triple compass" x={74} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2c6e9953965544cc1989a5d9984e152752cd0e65"
      }
    ]} />
    <Rectangle name="Your character" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Unicorn" x={241} y={276} w={112} h={108} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "4d568e2b42e3179d52badd23dd821b61be210e7d"
      }
    ]} />
    <Frame name="Tag: Unicorn" x={262} y={244} flex="row" w={98} h={30} gap={4} justify="center" items="center" bg="#33202E" rounded={15}>
      <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Comet</Text>
      <Icon name="lucide:chevron-right" size={14} color="#E3C4C0" />
    </Frame>
    <Frame name="Guild" x={20} y={416} flex="row" w={350} h={60} justify="between" items="center" py={0} px={14} bg="#472D3E" rounded={14}>
      <Frame name="Value" flex="row" gap={12} items="center">
        <Frame name="Art" flex="row" w={38} h={38} justify="center" items="center">
          <Rectangle name="Crest" w={30} h={36} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "f86a1948e4ad83de76fac1ceffd27ac38e06d927"
            }
          ]} />
        </Frame>
        <Text color="#F9FAFF" size={22} weight="bold" lineHeight={29}>Heron</Text>
      </Frame>
      <Frame name="Kind" flex="row" gap={6} items="center">
        <Text color="#E3C4C0" size={18} weight={600} lineHeight={23}>Guild</Text>
        <Icon name="lucide:chevron-right" size={20} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="League" x={20} y={482} flex="row" w={350} h={60} justify="between" items="center" py={0} px={14} bg="#472D3E" rounded={14}>
      <Frame name="Value" flex="row" gap={12} items="center">
        <Frame name="Art" flex="row" w={38} h={38} justify="center" items="center">
          <Rectangle name="League" w={38} h={38} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "b28ea17516c0fbf3a5204dcab2c4df4251d9bad2"
            }
          ]} />
        </Frame>
        <Text color="#F9FAFF" size={22} weight="bold" lineHeight={29}>Silver</Text>
      </Frame>
      <Frame name="Kind" flex="row" gap={6} items="center">
        <Text color="#E3C4C0" size={18} weight={600} lineHeight={23}>League</Text>
        <Icon name="lucide:chevron-right" size={20} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Specialty" x={20} y={548} flex="row" w={350} h={60} justify="between" items="center" py={0} px={14} bg="#472D3E" rounded={14}>
      <Frame name="Value" flex="row" gap={12} items="center">
        <Frame name="Art" flex="row" w={38} h={38} justify="center" items="center">
          <Rectangle name="Specialty" w={34} h={34} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
            }
          ]} />
        </Frame>
        <Text color="#F9FAFF" size={22} weight="bold" lineHeight={29}>Walker</Text>
      </Frame>
      <Frame name="Kind" flex="row" gap={6} items="center">
        <Text color="#E3C4C0" size={18} weight={600} lineHeight={23}>Specialty</Text>
        <Icon name="lucide:chevron-right" size={20} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Text x={20} y={624} color="#F9FAFF" size={26} weight={800} lineHeight={34}>Level 19</Text>
    <Text x={20} y={662} color="#E3C4C0" size={20} weight={600} lineHeight={26}>640 XP to level 20</Text>
    <Rectangle name="Track" x={20} y={698} w={350} h={12} bg="#5A3A4A" rounded={6} />
    <Rectangle name="Progress" x={20} y={698} w={214} h={12} bg="#FFCE51" rounded={6} />
    <Frame name="Header" x={20} y={56} flex="row" w={350} h={44} justify="between" items="center">
      <Frame name="Name" flex="row" h={44} gap={7} items="center">
        <Text color="#F9FAFF" size={27} font="Pixelify Sans" weight={600}>Trailkeeper</Text>
        <Icon name="lucide:pencil" size={19} color="#F9FAFF" />
      </Frame>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Coins" flex="row" h={44} gap={6} items="center" py={0} px={11} bg="#472D3E" rounded={22}>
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
          <Text color="#FFCE51" size={20} weight={800} lineHeight={26}>410</Text>
        </Frame>
        <Frame name="Settings" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
          <Icon name="lucide:settings" size={24} color="#F9FAFF" />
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