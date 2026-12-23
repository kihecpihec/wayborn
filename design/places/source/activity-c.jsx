<Frame name="C · Inbox and other camps" y={2000} flex="row" gap={60}>
  <Frame name="19 · Inbox" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Mailbox with letters" x={-1} w={392} h={316} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "6dbe7699ca306d92ebd0ddd453a61cd09b7e5b03"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Inbox</Text>
      </Frame>
      <Frame name="Notification settings" flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
        <Icon name="lucide:settings" size={20} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={44} items="center" p={3} bg="#2E2438" rounded={14}>
      <Frame name="All" flex="row" w={86} h={38} justify="center" items="center" bg="#5A4A6A" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>All</Text>
      </Frame>
      <Frame name="Territory" flex="row" w={86} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Territory</Text>
      </Frame>
      <Frame name="Friends" flex="row" w={86} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
      <Frame name="Guild" flex="row" w={86} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Guild</Text>
      </Frame>
    </Frame>
    <Frame name="Today" x={20} y={322} flex="row" w={350} h={28} justify="between" items="center">
      <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>Today</Text>
      <Text color="#FFCE51" size={15} weight="bold" lineHeight={20}>Mark all read</Text>
    </Frame>
    <Frame name="Territory changed" x={20} y={354} flex="row" w={350} h={60} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Frame name="Icon" flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
          <Icon name="lucide:flag" size={21} color="#FFC98A" />
        </Frame>
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Territory changed</Text>
          <Text color="#C9BCD6" weight={600} lineHeight={18}>0.87 ha  ·  12 min ago</Text>
        </Frame>
      </Frame>
      <Frame name="State" flex="row" gap={10} items="center">
        <Rectangle name="Unread" w={9} h={9} bg="#FFCE51" rounded={5} />
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={78} y={415} w={292} h={1} bg="#40344E" />
    <Frame name="Nika sent a request" x={20} y={418} flex="row" w={350} h={60} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Frame name="Portrait" w={44} h={44} bg="#40344E" rounded={22} overflow="hidden">
          <Rectangle name="Face" x={5} y={10} w={34} h={34} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "08c01d7754187572eb2379e27208749b47d56b34"
            }
          ]} />
        </Frame>
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Nika sent a request</Text>
          <Text color="#C9BCD6" weight={600} lineHeight={18}>1 hour ago</Text>
        </Frame>
      </Frame>
      <Frame name="State" flex="row" gap={10} items="center">
        <Rectangle name="Unread" w={9} h={9} bg="#FFCE51" rounded={5} />
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Frame name="Accept" x={20} y={484} flex="row" w={170} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Accept</Text>
    </Frame>
    <Frame name="Decline" x={200} y={484} flex="row" w={170} h={50} gap={10} justify="center" items="center" bg="#5A4A6A" rounded={14}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Decline</Text>
    </Frame>
    <Frame name="Comet is back" x={20} y={546} flex="row" w={350} h={60} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Frame name="Comet" flex="row" w={44} h={44} justify="center" items="center">
          <Rectangle name="Unicorn" w={36} h={36} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
            }
          ]} />
        </Frame>
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Comet is back</Text>
          <Text color="#C9BCD6" weight={600} lineHeight={18}>7 places captured  ·  2 hours ago</Text>
        </Frame>
      </Frame>
      <Frame name="State" flex="row" gap={10} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Frame name="Earlier" x={20} y={626} flex="row" w={350} h={28} justify="between" items="center">
      <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>Earlier</Text>
    </Frame>
    <Frame name="Guild invitation" x={20} y={660} flex="row" w={350} h={60} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Frame name="Icon" flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
          <Icon name="lucide:shield" size={21} color="#FFC98A" />
        </Frame>
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Guild invitation</Text>
          <Text color="#C9BCD6" weight={600} lineHeight={18}>Heron  ·  Yesterday</Text>
        </Frame>
      </Frame>
      <Frame name="State" flex="row" gap={10} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={78} y={721} w={292} h={1} bg="#40344E" />
    <Frame name="Friend request accepted" x={20} y={726} flex="row" w={350} h={60} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Frame name="Portrait" w={44} h={44} bg="#40344E" rounded={22} overflow="hidden">
          <Rectangle name="Face" x={5} y={10} w={34} h={34} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "a82a7bed35bca87c7d90ce9e483deba92d266cd7"
            }
          ]} />
        </Frame>
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Friend request accepted</Text>
          <Text color="#C9BCD6" weight={600} lineHeight={18}>Luka  ·  Tuesday</Text>
        </Frame>
      </Frame>
      <Frame name="State" flex="row" gap={10} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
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
  <Frame name="20 · All quiet" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Empty mailbox" x={-1} w={392} h={316} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "695ff9a31642b1516186aa6e6b791047b1db65a7"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Inbox</Text>
      </Frame>
      <Frame name="Notification settings" flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
        <Icon name="lucide:settings" size={20} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={44} items="center" p={3} bg="#2E2438" rounded={14}>
      <Frame name="All" flex="row" w={86} h={38} justify="center" items="center" bg="#5A4A6A" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>All</Text>
      </Frame>
      <Frame name="Territory" flex="row" w={86} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Territory</Text>
      </Frame>
      <Frame name="Friends" flex="row" w={86} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
      <Frame name="Guild" flex="row" w={86} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Guild</Text>
      </Frame>
    </Frame>
    <Frame name="Title" y={356} flex="row" w={390} h={39} justify="center">
      <Text color="#F9FAFF" size={30} font="Pixelify Sans" weight={600}>All quiet</Text>
    </Frame>
    <Frame name="Line" y={408} flex="row" w={390} h={20} justify="center">
      <Text color="#C9BCD6" size={15} weight={600} lineHeight={20}>Territory changes, friend requests</Text>
    </Frame>
    <Frame name="Line" y={429} flex="row" w={390} h={20} justify="center">
      <Text color="#C9BCD6" size={15} weight={600} lineHeight={20}>and guild news will appear here.</Text>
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
  <Frame name="21 · Territory changed" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Another flag on the hill" w={390} h={372} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "1e5f26ffd1aaf9a811ad6854074ddf84e02e19b1"
      }
    ]} />
    <Rectangle name="Changed zone" x={137} y={112} w={116} h={68} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "3aca37687b5eb8f299db17b1e815e68984da5839"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Territory changed</Text>
      </Frame>
    </Frame>
    <Frame name="Title" y={392} flex="row" w={390} h={35} justify="center">
      <Text color="#F9FAFF" size={27} font="Pixelify Sans" weight={600}>Luka claimed this area</Text>
    </Frame>
    <Frame name="Line" y={436} flex="row" w={390} h={21} justify="center">
      <Text color="#FFCE51" size={16} weight="bold" lineHeight={21}>0.87 ha  ·  12 min ago</Text>
    </Frame>
    <Frame name="Line" y={480} flex="row" w={390} h={20} justify="center">
      <Text color="#C9BCD6" size={15} weight={600} lineHeight={20}>You can still see the places you</Text>
    </Frame>
    <Frame name="Line" y={501} flex="row" w={390} h={20} justify="center">
      <Text color="#C9BCD6" size={15} weight={600} lineHeight={20}>discovered. Only ownership changed.</Text>
    </Frame>
    <Frame name="Show on map" x={20} y={684} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:map" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Show on map</Text>
    </Frame>
    <Frame name="View Luka’s camp" x={20} y={746} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#5A4A6A" rounded={14}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>View Luka’s camp</Text>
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
  <Frame name="22 · Update unavailable" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Empty mailbox" x={-1} w={392} h={316} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "695ff9a31642b1516186aa6e6b791047b1db65a7"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Inbox</Text>
      </Frame>
    </Frame>
    <Frame name="Title" y={356} flex="row" w={390} h={36} justify="center">
      <Text color="#F9FAFF" size={28} font="Pixelify Sans" weight={600}>Update unavailable</Text>
    </Frame>
    <Frame name="Line" y={408} flex="row" w={390} h={20} justify="center">
      <Text color="#C9BCD6" size={15} weight={600} lineHeight={20}>This update is no longer available.</Text>
    </Frame>
    <Frame name="Open inbox" x={20} y={464} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#5A4A6A" rounded={14}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Open inbox</Text>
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
  <Frame name="23 · A friend’s camp" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Their camp" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cfd58b43d301e4a97855b7c75a02cb0588a64a95"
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
    <Rectangle name="Maja" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "9faa7d2438d1153a9ab28871c76831b4a63aa39b"
      }
    ]} />
    <Rectangle name="Their unicorn" x={241} y={276} w={112} h={108} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "4d568e2b42e3179d52badd23dd821b61be210e7d"
      }
    ]} />
    <Frame name="Name: Pepper" x={270} y={246} flex="row" w={76} h={26} justify="center" items="center" bg="#33202E" rounded={13}>
      <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Pepper</Text>
    </Frame>
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={28} font="Pixelify Sans" weight={600}>Maja</Text>
      </Frame>
      <Frame name="More" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
        <Icon name="lucide:ellipsis" size={20} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Guild, league and connection" x={20} y={416} flex="row" w={350} h={44} gap={7}>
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
      <Frame name="Friends" flex="row" w={112} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Icon name="lucide:users" size={20} color="#88EDC0" />
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
    </Frame>
    <Frame name="Totals" x={20} y={478} flex="row" w={350} h={46}>
      <Frame name="Level" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>24</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Level</Text>
      </Frame>
      <Frame name="Since" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>2026</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Since</Text>
      </Frame>
      <Frame name="Shared" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>12</Text>
        <Text color="#E3C4C0" size={13} weight={600} lineHeight={17}>Shared</Text>
      </Frame>
    </Frame>
    <Frame name="Shared with friends" x={20} y={548} w={350} h={26}>
      <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>Shared with friends</Text>
    </Frame>
    <Frame name="Walk" x={20} y={584} flex="row" w={350} h={60} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Rectangle name="Mode" w={40} h={40} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Walk</Text>
          <Text color="#E3C4C0" weight={600} lineHeight={18}>3 ha  ·  38 min</Text>
        </Frame>
      </Frame>
      <Rectangle name="Captured zone" w={60} h={40} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "b745f9462e35bf7d599a03280a66d5c54300b309"
        }
      ]} />
    </Frame>
    <Rectangle name="Rule" x={74} y={645} w={296} h={1} bg="#5A3A4A" />
    <Frame name="Run" x={20} y={648} flex="row" w={350} h={60} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Rectangle name="Mode" w={40} h={40} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "ff1b872750e065564a13b821b95367eb78705288"
          }
        ]} />
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Run</Text>
          <Text color="#E3C4C0" weight={600} lineHeight={18}>6.4 km  ·  41 min</Text>
        </Frame>
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={74} y={709} w={296} h={1} bg="#5A3A4A" />
    <Frame name="Cycle" x={20} y={712} flex="row" w={350} h={60} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Rectangle name="Mode" w={40} h={40} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "a1476d84d3b2b4c811f257c7a6102703a93dfc9d"
          }
        ]} />
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Cycle</Text>
          <Text color="#E3C4C0" weight={600} lineHeight={18}>14 km  ·  52 min</Text>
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
  <Frame name="24 · Another player’s camp" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Their camp" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "868676f7f348bd8ce02f2af49d774d56e909714e"
      }
    ]} />
    <Rectangle name="Honor: Pathfinder" x={13} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Honor: Loopkeeper" x={74} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Jure" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7a15af28b3cca3a768e85e83f5184e50eec5e1b1"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={28} font="Pixelify Sans" weight={600}>Jure</Text>
      </Frame>
      <Frame name="More" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
        <Icon name="lucide:ellipsis" size={20} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Guild, league and connection" x={20} y={416} flex="row" w={350} h={44} gap={7}>
      <Frame name="Diamond League" flex="row" w={350} h={44} gap={8} justify="center" items="center" bg="#472D3E" rounded={14}>
        <Rectangle name="League" w={32} h={32} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "265492e5fa76c3a25ce7d7a41198a92e23b15f98"
          }
        ]} />
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Diamond League</Text>
      </Frame>
    </Frame>
    <Frame name="Private" x={167} y={496} flex="row" w={56} h={56} justify="center" items="center" bg="#472D3E" rounded={28}>
      <Icon name="lucide:lock" size={23} color="#FFD9B0" />
    </Frame>
    <Frame name="Line" y={568} flex="row" w={390} h={23} justify="center">
      <Text color="#F9FAFF" size={18} weight={800} lineHeight={23}>Only friends see shared adventures</Text>
    </Frame>
    <Frame name="Line" y={602} flex="row" w={390} h={20} justify="center">
      <Text color="#E3C4C0" size={15} weight={600} lineHeight={20}>Add Jure to see their level and the</Text>
    </Frame>
    <Frame name="Line" y={623} flex="row" w={390} h={20} justify="center">
      <Text color="#E3C4C0" size={15} weight={600} lineHeight={20}>adventures they choose to share.</Text>
    </Frame>
    <Frame name="Add friend" x={20} y={684} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:user-plus" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Add friend</Text>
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
  <Frame name="25 · No league or honors" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Their camp" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "92b028a416903c9452f3ff44e76aa01ca17e285b"
      }
    ]} />
    <Rectangle name="Nika" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "61751739057b8e241d1f241cbaf23f5604a4c88f"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={28} font="Pixelify Sans" weight={600}>Nika</Text>
      </Frame>
      <Frame name="More" flex="row" w={44} h={44} justify="center" items="center" bg="#472D3E" rounded={22}>
        <Icon name="lucide:ellipsis" size={20} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Private" x={167} y={466} flex="row" w={56} h={56} justify="center" items="center" bg="#472D3E" rounded={28}>
      <Icon name="lucide:lock" size={23} color="#FFD9B0" />
    </Frame>
    <Frame name="Line" y={538} flex="row" w={390} h={23} justify="center">
      <Text color="#F9FAFF" size={18} weight={800} lineHeight={23}>Only friends see shared adventures</Text>
    </Frame>
    <Frame name="Line" y={572} flex="row" w={390} h={20} justify="center">
      <Text color="#E3C4C0" size={15} weight={600} lineHeight={20}>Add Nika to see their level and the</Text>
    </Frame>
    <Frame name="Line" y={593} flex="row" w={390} h={20} justify="center">
      <Text color="#E3C4C0" size={15} weight={600} lineHeight={20}>adventures they choose to share.</Text>
    </Frame>
    <Frame name="Accept request" x={20} y={684} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:user-plus" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Accept request</Text>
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
  <Frame name="26 · Profile unavailable" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Their camp" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "c8a7e83735db6d844ee9f2655c9134e92b62b333"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Territory</Text>
      </Frame>
    </Frame>
    <Frame name="Title" y={446} flex="row" w={390} h={36} justify="center">
      <Text color="#F9FAFF" size={28} font="Pixelify Sans" weight={600}>Profile unavailable</Text>
    </Frame>
    <Frame name="Line" y={496} flex="row" w={390} h={20} justify="center">
      <Text color="#E3C4C0" size={15} weight={600} lineHeight={20}>You can still explore this area and</Text>
    </Frame>
    <Frame name="Line" y={517} flex="row" w={390} h={20} justify="center">
      <Text color="#E3C4C0" size={15} weight={600} lineHeight={20}>see the ground you’ve discovered.</Text>
    </Frame>
    <Frame name="Back to map" x={20} y={684} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:map" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Back to map</Text>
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