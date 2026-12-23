<Frame name="B · One note, collecting and history" y={1000} flex="row" gap={60}>
  <Frame name="12 · Daily goal" w={390} h={844} bg="#3A2018" rounded={44} overflow="hidden">
    <Rectangle name="Board close-up" y={-1} w={390} h={846} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7e5cf57e8a28490d85a15f46f775c8077c5bb33d"
      }
    ]} />
    <Frame name="Note" x={24} y={104} w={348} h={549}>
      <Rectangle name="Paper" w={348} h={549} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "4144ede7af8961ba7b04ea8b6ee36fd6700dfb9e"
        }
      ]} />
      <Rectangle name="Icon" x={135} y={30} w={72} h={72} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "960f6c3ed4cd001701b9a2f84e60a6760fe47059"
        }
      ]} />
      <Frame name="Line" y={114} flex="row" w={342} h={33} justify="center">
        <Text color="#33191F" size={25} weight={800} lineHeight={33}>Explore 20 places</Text>
      </Frame>
      <Frame name="Line" y={150} flex="row" w={342} h={39} justify="center">
        <Text color="#24548C" size={30} weight={800} lineHeight={39}>15 / 20</Text>
      </Frame>
      <Rectangle name="Track" x={24} y={202} w={294} h={10} bg="#33191F2E" rounded={2} />
      <Rectangle name="Progress" x={24} y={202} w={220.5} h={10} bg="#2F6BB0" rounded={2} />
      <Frame name="Line" y={224} flex="row" w={342} h={17} justify="center">
        <Text color="#694743" size={13} weight={600} lineHeight={17}>One new place or five revisits earn one credit.</Text>
      </Frame>
      <Frame name="Reward" x={24} y={262} flex="row" w={294} h={54} justify="center" items="center">
        <Frame name="XP" flex="col" w={146} gap={1} items="center">
          <Text color="#33191F" size={23} weight={800} lineHeight={30}>+60</Text>
          <Text color="#694743" weight={600} lineHeight={18}>XP</Text>
        </Frame>
        <Frame name="Coins" flex="col" w={146} gap={1} items="center">
          <Text color="#33191F" size={23} weight={800} lineHeight={30}>+18</Text>
          <Text color="#694743" weight={600} lineHeight={18}>Coins</Text>
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={24} y={334} w={294} h={1} bg="#33191F40" />
      <Frame name="Finish by" x={24} y={340} flex="row" w={294} h={44} justify="between" items="center">
        <Text color="#694743" size={15} weight={600} lineHeight={20}>Finish by</Text>
        <Text color="#33191F" size={15} weight={800} lineHeight={20}>Thu 01:00</Text>
      </Frame>
      <Rectangle name="Rule" x={24} y={389} w={294} h={1} bg="#33191F40" />
      <Frame name="Sync and collect by" x={24} y={394} flex="row" w={294} h={44} justify="between" items="center">
        <Text color="#694743" size={15} weight={600} lineHeight={20}>Sync and collect by</Text>
        <Text color="#33191F" size={15} weight={800} lineHeight={20}>Fri 01:00</Text>
      </Frame>
      <Rectangle name="Rule" x={24} y={443} w={294} h={1} bg="#33191F40" />
      <Frame name="What counts?" x={24} y={456} flex="row" w={294} h={48} justify="between" items="center">
        <Frame name="Label" flex="row" gap={11} items="center">
          <Icon name="lucide:circle-help" size={20} color="#33191F" />
          <Text color="#33191F" size={15} weight={800} lineHeight={20}>What counts?</Text>
        </Frame>
        <Icon name="lucide:chevron-down" size={20} color="#33191F" />
      </Frame>
    </Frame>
    <Frame name="Go to Map" x={24} y={676} flex="row" w={342} h={54} gap={10} justify="center" items="center" bg="#FFCE51" stroke="#33191F" strokeWidth={2} rounded={14}>
      <Icon name="lucide:map" size={20} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Go to Map</Text>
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
    <Frame name="Header" x={12} y={54} flex="row" w={350} h={44} gap={6} items="center">
      <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
        <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Daily goal</Text>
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
        <Icon name="lucide:flag" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="13 · Weekly goal" w={390} h={844} bg="#3A2018" rounded={44} overflow="hidden">
    <Rectangle name="Board close-up" y={-1} w={390} h={846} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7e5cf57e8a28490d85a15f46f775c8077c5bb33d"
      }
    ]} />
    <Frame name="Note" x={24} y={104} w={348} h={549}>
      <Rectangle name="Paper" w={348} h={549} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "6ad0d0b973b95a694c204bc9d62f3ce5582034e2"
        }
      ]} />
      <Rectangle name="Icon" x={141} y={24} w={60} h={60} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f2c6c7c0b02c5f938c96d099a88ac8ac16d73da8"
        }
      ]} />
      <Frame name="Line" y={92} flex="row" w={342} h={33} justify="center">
        <Text color="#33191F" size={25} weight={800} lineHeight={33}>Explore on 5 days</Text>
      </Frame>
      <Frame name="Line" y={126} flex="row" w={342} h={36} justify="center">
        <Text color="#93401F" size={28} weight={800} lineHeight={36}>3 / 5 days</Text>
      </Frame>
      <Rectangle name="Track" x={24} y={172} w={294} h={10} bg="#33191F2E" rounded={2} />
      <Rectangle name="Progress" x={24} y={172} w={176.4} h={10} bg="#B2512A" rounded={2} />
      <Frame name="Reward" x={24} y={196} flex="row" w={294} h={54} justify="center" items="center">
        <Frame name="XP" flex="col" w={146} gap={1} items="center">
          <Text color="#33191F" size={23} weight={800} lineHeight={30}>+180</Text>
          <Text color="#694743" weight={600} lineHeight={18}>XP</Text>
        </Frame>
        <Frame name="Coins" flex="col" w={146} gap={1} items="center">
          <Text color="#33191F" size={23} weight={800} lineHeight={30}>+40</Text>
          <Text color="#694743" weight={600} lineHeight={18}>Coins</Text>
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={24} y={260} w={294} h={1} bg="#33191F40" />
      <Frame name="Finish by" x={24} y={262} flex="row" w={294} h={44} justify="between" items="center">
        <Text color="#694743" size={15} weight={600} lineHeight={20}>Finish by</Text>
        <Text color="#33191F" size={15} weight={800} lineHeight={20}>Mon 01:00</Text>
      </Frame>
      <Rectangle name="Rule" x={24} y={306} w={294} h={1} bg="#33191F40" />
      <Frame name="Sync and collect by" x={24} y={308} flex="row" w={294} h={44} justify="between" items="center">
        <Text color="#694743" size={15} weight={600} lineHeight={20}>Sync and collect by</Text>
        <Text color="#33191F" size={15} weight={800} lineHeight={20}>Tue 01:00</Text>
      </Frame>
      <Rectangle name="Rule" x={24} y={352} w={294} h={1} bg="#33191F40" />
      <Frame name="What counts?" x={24} y={356} flex="row" w={294} h={48} justify="between" items="center">
        <Frame name="Label" flex="row" gap={11} items="center">
          <Icon name="lucide:circle-help" size={20} color="#33191F" />
          <Text color="#33191F" size={15} weight={800} lineHeight={20}>What counts?</Text>
        </Frame>
        <Icon name="lucide:chevron-up" size={20} color="#33191F" />
      </Frame>
      <Frame name="Days with a confirmed adventure" x={24} y={406} flex="row" w={294} h={24} gap={12} items="center">
        <Icon name="lucide:sparkles" size={18} color="#93401F" />
        <Text color="#694743" weight={600} lineHeight={18}>Days with a confirmed adventure</Text>
      </Frame>
      <Frame name="Walk, run or cycle" x={24} y={436} flex="row" w={294} h={24} gap={12} items="center">
        <Icon name="lucide:footprints" size={18} color="#93401F" />
        <Text color="#694743" weight={600} lineHeight={18}>Walk, run or cycle</Text>
      </Frame>
      <Frame name="Confirmed adventures only" x={24} y={466} flex="row" w={294} h={24} gap={12} items="center">
        <Icon name="lucide:shield-check" size={18} color="#93401F" />
        <Text color="#694743" weight={600} lineHeight={18}>Confirmed adventures only</Text>
      </Frame>
      <Frame name="This week’s window, in your timezone" x={24} y={496} flex="row" w={294} h={24} gap={12} items="center">
        <Icon name="lucide:clock-3" size={18} color="#93401F" />
        <Text color="#694743" weight={600} lineHeight={18}>This week’s window, in your timezone</Text>
      </Frame>
    </Frame>
    <Frame name="Go to Map" x={24} y={676} flex="row" w={342} h={54} gap={10} justify="center" items="center" bg="#FFCE51" stroke="#33191F" strokeWidth={2} rounded={14}>
      <Icon name="lucide:map" size={20} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Go to Map</Text>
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
    <Frame name="Header" x={12} y={54} flex="row" w={350} h={44} gap={6} items="center">
      <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
        <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Weekly goal</Text>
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
        <Icon name="lucide:flag" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="14 · Goal complete" w={390} h={844} bg="#3A2018" rounded={44} overflow="hidden">
    <Rectangle name="Board close-up" y={-1} w={390} h={846} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7e5cf57e8a28490d85a15f46f775c8077c5bb33d"
      }
    ]} />
    <Frame name="Note" x={24} y={104} w={348} h={549}>
      <Rectangle name="Paper" w={348} h={549} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9614083af053f6cab7d9e90af8fda3ea92f9ca4a"
        }
      ]} />
      <Rectangle name="Icon" x={117} y={38} w={108} h={108} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "960f6c3ed4cd001701b9a2f84e60a6760fe47059"
        }
      ]} />
      <Frame name="Line" y={170} flex="row" w={342} h={33} justify="center">
        <Text color="#33191F" size={25} weight={800} lineHeight={33}>Explore 20 places</Text>
      </Frame>
      <Frame name="Line" y={208} flex="row" w={342} h={42} justify="center">
        <Text color="#1F6B45" size={32} weight={800} lineHeight={42}>20 / 20</Text>
      </Frame>
      <Rectangle name="Progress" x={24} y={266} w={294} h={10} bg="#1F6B45" rounded={2} />
      <Frame name="Line" y={292} flex="row" w={342} h={20} justify="center">
        <Text color="#694743" size={15} weight={600} lineHeight={20}>All 20 credits confirmed.</Text>
      </Frame>
      <Frame name="Reward" x={24} y={344} flex="row" w={294} h={54} justify="center" items="center">
        <Frame name="XP" flex="col" w={146} gap={1} items="center">
          <Text color="#33191F" size={23} weight={800} lineHeight={30}>+60</Text>
          <Text color="#694743" weight={600} lineHeight={18}>XP</Text>
        </Frame>
        <Frame name="Coins" flex="col" w={146} gap={1} items="center">
          <Text color="#33191F" size={23} weight={800} lineHeight={30}>+18</Text>
          <Text color="#694743" weight={600} lineHeight={18}>Coins</Text>
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={24} y={424} w={294} h={1} bg="#33191F40" />
      <Frame name="Collect by" x={24} y={432} flex="row" w={294} h={44} justify="between" items="center">
        <Text color="#694743" size={15} weight={600} lineHeight={20}>Collect by</Text>
        <Text color="#33191F" size={15} weight={800} lineHeight={20}>Fri 01:00</Text>
      </Frame>
      <Rectangle name="Rule" x={24} y={484} w={294} h={1} bg="#33191F40" />
    </Frame>
    <Frame name="Collect" x={24} y={676} flex="row" w={342} h={54} gap={10} justify="center" items="center" bg="#FFCE51" stroke="#33191F" strokeWidth={2} rounded={14}>
      <Icon name="lucide:gift" size={20} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Collect</Text>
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
    <Frame name="Header" x={12} y={54} flex="row" w={350} h={44} gap={6} items="center">
      <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
        <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Goal complete</Text>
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
        <Icon name="lucide:flag" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="15 · Goal collected" w={390} h={844} bg="#3A2018" rounded={44} overflow="hidden">
    <Rectangle name="Board close-up" y={-1} w={390} h={846} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7e5cf57e8a28490d85a15f46f775c8077c5bb33d"
      }
    ]} />
    <Rectangle name="Light" x={75} y={100} w={240} h={240} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "54d6869ba6e4f978ce200b7b3edabbc6e2bcfbaa"
      }
    ]} />
    <Rectangle name="Coin" x={159} y={184} w={72} h={72} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
      }
    ]} />
    <Frame name="Note" x={24} y={324} w={348} h={351}>
      <Rectangle name="Paper" w={348} h={351} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "79011fc9fb481cbcb32929f8725972cb785da2fe"
        }
      ]} />
      <Frame name="Title" y={52} flex="row" w={342} h={44} justify="center">
        <Text color="#33191F" size={34} font="Pixelify Sans" weight={600}>Goal collected</Text>
      </Frame>
      <Frame name="Line" y={112} flex="row" w={342} h={26} justify="center">
        <Text color="#1F6B45" size={20} weight={800} lineHeight={26}>+60 XP  ·  +18 coins</Text>
      </Frame>
      <Rectangle name="Track" x={24} y={176} w={294} h={10} bg="#33191F2E" rounded={2} />
      <Rectangle name="Progress" x={24} y={176} w={102.89999999999999} h={10} bg="#B0691F" rounded={2} />
      <Frame name="Line" y={204} flex="row" w={342} h={20} justify="center">
        <Text color="#694743" size={15} weight={600} lineHeight={20}>1,235 XP to level 20</Text>
      </Frame>
      <Frame name="Stamp" x={81} y={262} flex="row" w={180} h={40} gap={8} justify="center" items="center">
        <Icon name="lucide:check" size={19} color="#1F6B45" />
        <Text color="#1F6B45" size={15} weight={800} lineHeight={20}>Explore 20 places</Text>
      </Frame>
    </Frame>
    <Frame name="Done" x={24} y={738} flex="row" w={342} h={54} gap={10} justify="center" items="center" bg="#FFCE51" stroke="#33191F" strokeWidth={2} rounded={14}>
      <Icon name="lucide:check" size={20} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Done</Text>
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
  <Frame name="16 · Collected, with a new level" w={390} h={844} bg="#3A2018" rounded={44} overflow="hidden">
    <Rectangle name="Board close-up" y={-1} w={390} h={846} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7e5cf57e8a28490d85a15f46f775c8077c5bb33d"
      }
    ]} />
    <Rectangle name="Light" x={95} y={40} w={200} h={200} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "54d6869ba6e4f978ce200b7b3edabbc6e2bcfbaa"
      }
    ]} />
    <Rectangle name="Coin" x={165} y={110} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
      }
    ]} />
    <Frame name="Note" x={24} y={170} w={348} h={549}>
      <Rectangle name="Paper" w={348} h={549} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9614083af053f6cab7d9e90af8fda3ea92f9ca4a"
        }
      ]} />
      <Frame name="Title" y={36} flex="row" w={342} h={42} justify="center">
        <Text color="#33191F" size={32} font="Pixelify Sans" weight={600}>Goal collected</Text>
      </Frame>
      <Frame name="Line" y={88} flex="row" w={342} h={25} justify="center">
        <Text color="#1F6B45" size={19} weight={800} lineHeight={25}>+60 XP  ·  +18 coins</Text>
      </Frame>
      <Rectangle name="Rule" x={24} y={142} w={294} h={1} bg="#33191F40" />
      <Frame name="Line" y={184} flex="row" w={342} h={39} justify="center">
        <Text color="#33191F" size={30} weight={800} lineHeight={39}>Level 20</Text>
      </Frame>
      <Frame name="Level reward" x={24} y={262} w={294} h={84}>
        <Rectangle name="Icon" x={8} y={14} w={54} h={54} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
          }
        ]} />
        <Text x={86} y={18} color="#33191F" size={17} weight={800} lineHeight={22}>Level reward</Text>
        <Text x={86} y={43} color="#694743" size={15} weight={600} lineHeight={20}>+5 coins</Text>
      </Frame>
      <Rectangle name="Rule" x={24} y={352} w={294} h={1} bg="#33191F40" />
      <Frame name="Ridgeline jacket" x={24} y={362} w={294} h={84}>
        <Rectangle name="Icon" y={6} w={70} h={70} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "88ed6b4a8a12f3bbbbf28259a52d6d00f8b4dc3b"
          }
        ]} />
        <Text x={86} y={18} color="#33191F" size={17} weight={800} lineHeight={22}>Ridgeline jacket</Text>
        <Text x={86} y={43} color="#694743" size={15} weight={600} lineHeight={20}>Outfit unlocked</Text>
      </Frame>
      <Rectangle name="Rule" x={24} y={456} w={294} h={1} bg="#33191F40" />
    </Frame>
    <Frame name="Done" x={24} y={738} flex="row" w={342} h={54} gap={10} justify="center" items="center" bg="#FFCE51" stroke="#33191F" strokeWidth={2} rounded={14}>
      <Icon name="lucide:check" size={20} color="#141821" />
      <Text color="#141821" size={17} weight={800} lineHeight={22}>Done</Text>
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
  <Frame name="17 · Goal has ended" w={390} h={844} bg="#3A2018" rounded={44} overflow="hidden">
    <Rectangle name="Board close-up" y={-1} w={390} h={846} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7e5cf57e8a28490d85a15f46f775c8077c5bb33d"
      }
    ]} />
    <Frame name="Note" x={24} y={104} w={348} h={375}>
      <Rectangle name="Paper" w={348} h={375} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "e8f26f55ae2090fdb03e89dc0dc0ed6a3708383b"
        }
      ]} />
      <Rectangle name="Icon" x={135} y={32} w={72} h={72} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "960f6c3ed4cd001701b9a2f84e60a6760fe47059"
        }
      ]} opacity={0.45} />
      <Frame name="Line" y={120} flex="row" w={342} h={31} justify="center">
        <Text color="#33191F" size={24} weight={800} lineHeight={31}>This goal has ended</Text>
      </Frame>
      <Frame name="Line" y={162} flex="row" w={342} h={18} justify="center">
        <Text color="#4F3531" weight="bold" lineHeight={18}>Explore 20 places  ·  15 / 20 confirmed</Text>
      </Frame>
      <Rectangle name="Track" x={24} y={198} w={294} h={10} bg="#33191F2E" rounded={2} />
      <Rectangle name="Progress" x={24} y={198} w={220.5} h={10} bg="#5E5350" rounded={2} />
      <Rectangle name="Rule" x={24} y={238} w={294} h={1} bg="#33191F40" />
      <Icon name="lucide:clock-3" size={20} color="#33191F" />
      <Text x={56} y={258} color="#4F3531" size={15} weight={600} lineHeight={20}>Late syncs can still count toward</Text>
      <Text x={56} y={280} color="#4F3531" size={15} weight={600} lineHeight={20}>mastery.</Text>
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
    <Frame name="Header" x={12} y={54} flex="row" w={350} h={44} gap={6} items="center">
      <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
        <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Expired goal</Text>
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
        <Icon name="lucide:flag" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="18 · Completed goals" w={390} h={844} bg="#3A2018" rounded={44} overflow="hidden">
    <Rectangle name="Board close-up" y={-1} w={390} h={846} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7e5cf57e8a28490d85a15f46f775c8077c5bb33d"
      }
    ]} />
    <Frame name="Weeks" x={20} y={108} flex="row" w={350} h={44} items="center" p={3} bg="#1D304D" rounded={14}>
      <Frame name="This week" flex="row" w={172} h={38} justify="center" items="center" bg="#3B5272" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>This week</Text>
      </Frame>
      <Frame name="Last week" flex="row" w={172} h={38} justify="center" items="center" bg="#1D304D" rounded={11}>
        <Text color="#B8C9DD" size={15} weight="bold" lineHeight={20}>Last week</Text>
      </Frame>
    </Frame>
    <Frame name="Notebook page" x={24} y={166} w={348} h={573}>
      <Rectangle name="Paper" w={348} h={573} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "1bc926aad1dd22c9d21664a018e3b46eeef5b992"
        }
      ]} />
      <Frame name="Totals" x={24} y={30} flex="row" w={294} h={60} justify="center" items="center">
        <Frame name="XP collected" flex="col" w={146} gap={1} items="center">
          <Text color="#33191F" size={24} weight={800} lineHeight={31}>+100</Text>
          <Text color="#694743" weight={600} lineHeight={18}>XP collected</Text>
        </Frame>
        <Frame name="Coins" flex="col" w={146} gap={1} items="center">
          <Text color="#33191F" size={24} weight={800} lineHeight={31}>+28</Text>
          <Text color="#694743" weight={600} lineHeight={18}>Coins</Text>
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={24} y={112} w={294} h={1} bg="#33191F40" />
      <Frame name="Explore places" x={24} y={118} w={294} h={64}>
        <Rectangle name="Icon" y={13} w={36} h={36} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "960f6c3ed4cd001701b9a2f84e60a6760fe47059"
          }
        ]} />
        <Text x={52} y={11} color="#33191F" size={16} weight={800} lineHeight={21}>Explore places</Text>
        <Text x={52} y={34} color="#694743" weight={600} lineHeight={18}>Tuesday  ·  Collected</Text>
        <Frame name="XP" x={214} y={20} flex="row" w={80} h={22} justify="end">
          <Text color="#1F6B45" size={15} weight={800} lineHeight={20}>+60 XP</Text>
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={24} y={186} w={294} h={1} bg="#33191F40" />
      <Frame name="Daily distance" x={24} y={192} w={294} h={64}>
        <Rectangle name="Icon" y={13} w={36} h={36} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "fbc65c14b2fcff79788a2f3576c6632cf8b5b1a7"
          }
        ]} />
        <Text x={52} y={11} color="#33191F" size={16} weight={800} lineHeight={21}>Daily distance</Text>
        <Text x={52} y={34} color="#694743" weight={600} lineHeight={18}>Monday  ·  Collected</Text>
        <Frame name="XP" x={214} y={20} flex="row" w={80} h={22} justify="end">
          <Text color="#1F6B45" size={15} weight={800} lineHeight={20}>+40 XP</Text>
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={24} y={260} w={294} h={1} bg="#33191F40" />
      <Rectangle name="Rule" x={24} y={334} w={294} h={1} bg="#33191F40" />
      <Rectangle name="Rule" x={24} y={408} w={294} h={1} bg="#33191F40" />
      <Rectangle name="Rule" x={24} y={482} w={294} h={1} bg="#33191F40" />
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
    <Frame name="Header" x={12} y={54} flex="row" w={350} h={44} gap={6} items="center">
      <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
        <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Completed goals</Text>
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
        <Icon name="lucide:flag" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="19 · Nothing collected yet" w={390} h={844} bg="#3A2018" rounded={44} overflow="hidden">
    <Rectangle name="Board close-up" y={-1} w={390} h={846} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7e5cf57e8a28490d85a15f46f775c8077c5bb33d"
      }
    ]} />
    <Frame name="Weeks" x={20} y={108} flex="row" w={350} h={44} items="center" p={3} bg="#1D304D" rounded={14}>
      <Frame name="This week" flex="row" w={172} h={38} justify="center" items="center" bg="#3B5272" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>This week</Text>
      </Frame>
      <Frame name="Last week" flex="row" w={172} h={38} justify="center" items="center" bg="#1D304D" rounded={11}>
        <Text color="#B8C9DD" size={15} weight="bold" lineHeight={20}>Last week</Text>
      </Frame>
    </Frame>
    <Frame name="Empty" x={24} y={200} w={342} h={138}>
      <Rectangle name="Paper" w={342} h={138} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "7f012443b2cbc82117e1c6b6b1f2bb1311b401d7"
        }
      ]} />
      <Frame name="Line" y={58} flex="row" w={342} h={23} justify="center">
        <Text color="#33191F" size={18} weight={800} lineHeight={23}>Nothing here yet.</Text>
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
    <Frame name="Header" x={12} y={54} flex="row" w={350} h={44} gap={6} items="center">
      <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
        <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Completed goals</Text>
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
        <Icon name="lucide:flag" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
</Frame>