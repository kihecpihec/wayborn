<Frame name="Style 1 · Castle Hill at dusk" x={520} y={1200} flex="row" w={1290} h={844} gap={60}>
  <Frame name="1 Profile" w={390} h={844} bg="#13211D" rounded={44} overflow="hidden">
    <Frame name="Hero" y={104} w={390} h={280}>
      <Rectangle name="profile art" w={390} h={280} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f13464cbef47801daa23cbd32fe11c68470db810"
        }
      ]} />
      <Rectangle name="avatar art" x={188} y={60} w={96} h={160} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "303e4da601b6f4f7d195bfc1de1e35bb6a7d0be3"
        }
      ]} />
      <Frame name="League" x={20} y={226} flex="row" h={44} gap={8} items="center" py={0} px={10} bg="#13211D" stroke="#33493F" rounded={6}>
        <Rectangle name="League badge" w={32} h={32} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "0df9a6f6e6fb75e806528e29bb7d2389bd2c362f"
          }
        ]} />
        <Text color="#F4F0E4" size={15} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={19}>Silver League</Text>
      </Frame>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F4F0E4" size={16} font="Atkinson Hyperlegible Next" weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" w={64} h={18} gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#F4F0E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F4F0E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#F4F0E4" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={60} flex="row" w={350} h={40} justify="between" items="center">
      <Text color="#F4F0E4" size={26} font="Pixelify Sans" weight={600} lineHeight={33}>Trailkeeper</Text>
      <Frame name="Wallet" flex="row" h={40} gap={8} items="center">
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
        <Text color="#FFC83D" size={17} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={21}>410</Text>
        <Frame name="gap" w={8} h={8} />
        <Icon name="pixelarticons:sliders" size={24} color="#F4F0E4" />
      </Frame>
    </Frame>
    <Frame name="Identity" x={20} y={398} flex="row" w={350} h={46} gap={12} items="center">
      <Rectangle name="Guild emblem" w={32} h={38} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f86a1948e4ad83de76fac1ceffd27ac38e06d927"
        }
      ]} />
      <Frame name="Guild" flex="col" grow={1}>
        <Text color="#AFC1B6" size={13} font="Atkinson Hyperlegible Next" weight="medium" lineHeight={16}>Guild</Text>
        <Text color="#F4F0E4" size={18} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={23}>Heron</Text>
      </Frame>
      <Frame name="Specialty" flex="col" grow={1}>
        <Text color="#AFC1B6" size={13} font="Atkinson Hyperlegible Next" weight="medium" lineHeight={16}>Specialty</Text>
        <Text color="#F4F0E4" size={18} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={23}>Walker</Text>
      </Frame>
    </Frame>
    <Frame name="Customize" x={20} y={458} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFC83D" rounded={6} shadow="0 4 0 #8F5E10">
      <Text color="#13211D" size={17} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={21}>Customize</Text>
    </Frame>
    <Frame name="Level" x={20} y={530} flex="col" w={350} gap={8}>
      <Frame name="Level row" flex="row" w={350} justify="between" items="end">
        <Text color="#F4F0E4" size={19} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={24}>Level 19</Text>
        <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>640 XP to level 20</Text>
      </Frame>
      <Frame name="Progress" flex="row" w={350} h={8} gap={2}>
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="done" w={15.600000381469727} h={8} grow={1} bg="#FFC83D" />
        <Rectangle name="left" w={15.600000381469727} h={8} grow={1} bg="#33493F" />
        <Rectangle name="left" w={15.600000381469727} h={8} grow={1} bg="#33493F" />
        <Rectangle name="left" w={15.600000381469727} h={8} grow={1} bg="#33493F" />
        <Rectangle name="left" w={15.600000381469727} h={8} grow={1} bg="#33493F" />
        <Rectangle name="left" w={15.600000381469727} h={8} grow={1} bg="#33493F" />
        <Rectangle name="left" w={15.600000381469727} h={8} grow={1} bg="#33493F" />
        <Rectangle name="left" w={15.600000381469727} h={8} grow={1} bg="#33493F" />
      </Frame>
    </Frame>
    <Frame name="Stats" x={20} y={588} flex="row" w={350}>
      <Frame name="Adventures" flex="col" grow={1}>
        <Text color="#F4F0E4" size={22} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={28}>48</Text>
        <Text color="#AFC1B6" size={13} font="Atkinson Hyperlegible Next" weight="medium" lineHeight={16}>Adventures</Text>
      </Frame>
      <Frame name="Explored" flex="col" grow={1}>
        <Text color="#F4F0E4" size={22} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={28}>12.6 ha</Text>
        <Text color="#AFC1B6" size={13} font="Atkinson Hyperlegible Next" weight="medium" lineHeight={16}>Explored</Text>
      </Frame>
      <Frame name="Held now" flex="col" grow={1}>
        <Text color="#F4F0E4" size={22} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={28}>3.2 ha</Text>
        <Text color="#AFC1B6" size={13} font="Atkinson Hyperlegible Next" weight="medium" lineHeight={16}>Held now</Text>
      </Frame>
    </Frame>
    <Frame name="Links" x={20} y={644} flex="col" w={350}>
      <Frame name={"Stats & achievements"} flex="row" w={350} h={48} gap={14} items="center" stroke="#33493F" strokeWeights={{ top: 0, right: 0, bottom: 1, left: 0 }}>
        <Icon name="pixelarticons:chart-bar" size={24} color="#AFC1B6" />
        <Frame name="Label" flex="row" grow={1}>
          <Text color="#F4F0E4" size={16} font="Atkinson Hyperlegible Next" weight={600} lineHeight={20}>{"Stats & achievements"}</Text>
        </Frame>
        <Icon name="pixelarticons:chevron-right" size={20} color="#AFC1B6" />
      </Frame>
      <Frame name="Collection" flex="row" w={350} h={48} gap={14} items="center" strokeWeights={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <Icon name="pixelarticons:archive" size={24} color="#AFC1B6" />
        <Frame name="Label" flex="row" grow={1}>
          <Text color="#F4F0E4" size={16} font="Atkinson Hyperlegible Next" weight={600} lineHeight={20}>Collection</Text>
        </Frame>
        <Icon name="pixelarticons:chevron-right" size={20} color="#AFC1B6" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={746} flex="row" w={366} h={64} items="center" py={0} px={6} bg="#1E312A" stroke="#33493F" rounded={32}>
      <Frame name="Map tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:map" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Map</Text>
      </Frame>
      <Frame name="Activity tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:human-run" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Activity</Text>
      </Frame>
      <Frame name="Guild tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:shield" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Guild</Text>
      </Frame>
      <Frame name="Goals tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:flag" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Goals</Text>
      </Frame>
      <Frame name="Profile tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:user" size={24} color="#FFC83D" />
        <Text color="#FFC83D" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F4F0E4" rounded={3} />
  </Frame>
  <Frame name="1 Goals" w={390} h={844} bg="#13211D" rounded={44} overflow="hidden">
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F4F0E4" size={16} font="Atkinson Hyperlegible Next" weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" w={64} h={18} gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#F4F0E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F4F0E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#F4F0E4" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={62} flex="row" w={350} h={40} justify="between" items="center">
      <Text color="#F4F0E4" size={30} font="Atkinson Hyperlegible Next" weight={800} lineHeight={38}>Goals</Text>
      <Icon name="pixelarticons:clock" size={24} color="#F4F0E4" />
    </Frame>
    <Frame name="Segments" x={20} y={112} flex="row" w={350} h={44} p={4} bg="#1E312A" rounded={8}>
      <Frame name="Now" flex="row" h={36} grow={1} justify="center" items="center" bg="#F4F0E4" rounded={5}>
        <Text color="#13211D" size={15} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={19}>Now</Text>
      </Frame>
      <Frame name="Mastery" flex="row" h={36} grow={1} justify="center" items="center" bg="#1E312A" rounded={5}>
        <Text color="#AFC1B6" size={15} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={19}>Mastery</Text>
      </Frame>
      <Frame name="Trials" flex="row" h={36} grow={1} justify="center" items="center" bg="#1E312A" rounded={5}>
        <Text color="#AFC1B6" size={15} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={19}>Trials</Text>
      </Frame>
    </Frame>
    <Frame name="Pinned" y={174} w={390} h={122} overflow="hidden">
      <Rectangle name="pinned art" w={390} h={122} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "918f5eda55a7a865c08105ee61fe0ba77a1c8e85"
        }
      ]} />
      <Rectangle name="Shade" w={390} h={122} fills={[
        linearGradient([["#13211DF2", 0], ["#13211DCC", 0.55], ["#13211D33", 1]])
      ]} />
      <Frame name="Text" x={20} y={16} flex="col" w={300} gap={4}>
        <Text color="#FFC83D" font="Atkinson Hyperlegible Next" weight="bold" lineHeight={18}>Pinned · Loopkeeper</Text>
        <Text color="#F4F0E4" size={21} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={26}>Close a valid loop</Text>
        <Text color="#F4F0E4" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>19 of 20 days, then the Meridian mantle</Text>
      </Frame>
    </Frame>
    <Frame name="Daily" x={20} y={318} flex="col" w={350} gap={20}>
      <Frame name="Head" flex="row" w={350} justify="between" items="end">
        <Text color="#F4F0E4" size={20} font="Atkinson Hyperlegible Next" weight={800} lineHeight={25}>Daily</Text>
        <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>6h 12m left</Text>
      </Frame>
      <Frame name="Walk 3 km" flex="row" w={350} gap={16}>
        <Frame name="Icon" flex="row" w={40} h={40} justify="center" items="center">
          <Rectangle name="boot art" position="absolute" x={0} y={0} w={36} h={33} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "b45bcee48f681b43d25091ea7ab798c562fed88d"
            }
          ]} />
        </Frame>
        <Frame name="Body" flex="col" w={294} gap={5}>
          <Frame name="Title row" flex="row" w={294} justify="between">
            <Text color="#F4F0E4" size={17} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={21}>Walk 3 km</Text>
            <Text color="#F4F0E4" size={16} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={20}>70%</Text>
          </Frame>
          <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>40 XP, 10 coins</Text>
          <Frame name="Progress" flex="row" w={294} h={8} gap={2}>
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="left" w={12.800000190734863} h={8} grow={1} bg="#33493F" />
            <Rectangle name="left" w={12.800000190734863} h={8} grow={1} bg="#33493F" />
            <Rectangle name="left" w={12.800000190734863} h={8} grow={1} bg="#33493F" />
            <Rectangle name="left" w={12.800000190734863} h={8} grow={1} bg="#33493F" />
            <Rectangle name="left" w={12.800000190734863} h={8} grow={1} bg="#33493F" />
            <Rectangle name="left" w={12.800000190734863} h={8} grow={1} bg="#33493F" />
          </Frame>
        </Frame>
      </Frame>
      <Frame name="Explore 20 places" flex="row" w={350} gap={16}>
        <Frame name="Icon" flex="row" w={40} h={40} justify="center" items="center">
          <Rectangle name="compass art" position="absolute" x={0} y={0} w={36} h={36} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "71eb342b9154da2b8840be543d18b7af8885ab5a"
            }
          ]} />
        </Frame>
        <Frame name="Body" flex="col" w={294} gap={5}>
          <Frame name="Title row" flex="row" w={294} justify="between">
            <Text color="#F4F0E4" size={17} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={21}>Explore 20 places</Text>
            <Text color="#F4F0E4" size={16} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={20}>15 / 20</Text>
          </Frame>
          <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>60 XP, 18 coins</Text>
          <Frame name="Progress" flex="row" w={294} h={8} gap={2}>
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={12.800000190734863} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="left" w={12.800000190734863} h={8} grow={1} bg="#33493F" />
            <Rectangle name="left" w={12.800000190734863} h={8} grow={1} bg="#33493F" />
            <Rectangle name="left" w={12.800000190734863} h={8} grow={1} bg="#33493F" />
            <Rectangle name="left" w={12.800000190734863} h={8} grow={1} bg="#33493F" />
            <Rectangle name="left" w={12.800000190734863} h={8} grow={1} bg="#33493F" />
          </Frame>
        </Frame>
      </Frame>
      <Frame name="Close a loop" flex="row" w={350} gap={16}>
        <Frame name="Icon" flex="row" w={40} h={40} justify="center" items="center">
          <Rectangle name="loop art" position="absolute" x={0} y={0} w={36} h={33} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "2f915e080edaf89699419442e2c2298caf8dee8b"
            }
          ]} />
        </Frame>
        <Frame name="Body" flex="col" w={294} gap={5}>
          <Frame name="Title row" flex="row" w={294} justify="between">
            <Text color="#F4F0E4" size={17} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={21}>Close a loop</Text>
            <Text color="#F4F0E4" size={16} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={20}>0 / 1</Text>
          </Frame>
          <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>80 XP, 10 coins</Text>
          <Frame name="Progress" flex="row" w={294} h={8} gap={2}>
            <Rectangle name="left" w={294} h={8} grow={1} bg="#33493F" />
          </Frame>
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Weekly" x={20} y={614} flex="col" w={350} gap={18}>
      <Frame name="Head" flex="row" w={350} justify="between" items="end">
        <Text color="#F4F0E4" size={20} font="Atkinson Hyperlegible Next" weight={800} lineHeight={25}>Weekly</Text>
        <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>4d 6h left</Text>
      </Frame>
      <Frame name="Explore on 5 days" flex="row" w={350} gap={16}>
        <Frame name="Icon" flex="row" w={40} h={40} justify="center" items="center">
          <Rectangle name="calendar art" position="absolute" x={0} y={0} w={36} h={28} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "7a7f7e70fa7ce7c4051cb4629e6bde1a0567c8cc"
            }
          ]} />
        </Frame>
        <Frame name="Body" flex="col" w={294} gap={5}>
          <Frame name="Title row" flex="row" w={294} justify="between">
            <Text color="#F4F0E4" size={17} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={21}>Explore on 5 days</Text>
            <Text color="#F4F0E4" size={16} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={20}>3 / 5</Text>
          </Frame>
          <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>180 XP, 40 coins</Text>
          <Frame name="Progress" flex="row" w={294} h={8} gap={2}>
            <Rectangle name="done" w={57.20000076293945} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={57.20000076293945} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="done" w={57.20000076293945} h={8} grow={1} bg="#FFC83D" />
            <Rectangle name="left" w={57.20000076293945} h={8} grow={1} bg="#33493F" />
            <Rectangle name="left" w={57.20000076293945} h={8} grow={1} bg="#33493F" />
          </Frame>
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={746} flex="row" w={366} h={64} items="center" py={0} px={6} bg="#1E312A" stroke="#33493F" rounded={32}>
      <Frame name="Map tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:map" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Map</Text>
      </Frame>
      <Frame name="Activity tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:human-run" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Activity</Text>
      </Frame>
      <Frame name="Guild tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:shield" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Guild</Text>
      </Frame>
      <Frame name="Goals tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:flag" size={24} color="#FFC83D" />
        <Text color="#FFC83D" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Goals</Text>
      </Frame>
      <Frame name="Profile tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:user" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F4F0E4" rounded={3} />
  </Frame>
  <Frame name="1 Journal" w={390} h={844} bg="#13211D" rounded={44} overflow="hidden">
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F4F0E4" size={16} font="Atkinson Hyperlegible Next" weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" w={64} h={18} gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#F4F0E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F4F0E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#F4F0E4" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={62} flex="row" w={350} h={40} justify="between" items="center">
      <Text color="#F4F0E4" size={30} font="Atkinson Hyperlegible Next" weight={800} lineHeight={38}>Activity</Text>
      <Frame name="Actions" flex="row" h={24} gap={20}>
        <Icon name="pixelarticons:users" size={24} color="#F4F0E4" />
        <Icon name="pixelarticons:notification" size={24} color="#F4F0E4" />
      </Frame>
    </Frame>
    <Frame name="Segments" x={20} y={112} flex="row" w={350} h={44} p={4} bg="#1E312A" rounded={8}>
      <Frame name="Journal" flex="row" h={36} grow={1} justify="center" items="center" bg="#F4F0E4" rounded={5}>
        <Text color="#13211D" size={15} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={19}>Journal</Text>
      </Frame>
      <Frame name="Friends" flex="row" h={36} grow={1} justify="center" items="center" bg="#1E312A" rounded={5}>
        <Text color="#AFC1B6" size={15} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={19}>Friends</Text>
      </Frame>
    </Frame>
    <Frame name="Today" x={20} y={180} flex="col" w={350} gap={10}>
      <Frame name="Head" flex="row" w={350} justify="between" items="end">
        <Text color="#F4F0E4" size={20} font="Atkinson Hyperlegible Next" weight={800} lineHeight={25}>Today</Text>
        <Text color="#FFC83D" size={15} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={19}>Sync now</Text>
      </Frame>
      <Frame name="Morning walk" flex="row" w={350} h={76} gap={14} items="center">
        <Frame name="Walk map, pending" w={68} h={68} stroke="#FFC83D" strokeWidth={2} strokeDash={[4, 4]}>
          <Rectangle name="Map" x={5} y={5} w={58} h={58} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "af4f3ab390f8272494e1005467e339a609362618"
            }
          ]} />
        </Frame>
        <Frame name="Body" flex="col" grow={1} gap={3}>
          <Text color="#F4F0E4" size={17} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={21}>Morning walk</Text>
          <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>2.1 km, 24 min</Text>
        </Frame>
        <Text color="#FFC83D" size={15} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={19}>Pending</Text>
        <Icon name="pixelarticons:chevron-right" size={18} color="#AFC1B6" />
      </Frame>
      <Frame name="Notice" flex="col" w={350} py={12} px={14} bg="#1E312A" rounded={6}>
        <Text name="Notice text" w={322} color="#F4F0E4" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={19}>Saved on this device. Rewards appear after sync.</Text>
      </Frame>
    </Frame>
    <Frame name="Earlier" x={20} y={374} flex="col" w={350} gap={12}>
      <Text color="#F4F0E4" size={20} font="Atkinson Hyperlegible Next" weight={800} lineHeight={25}>Earlier</Text>
      <Frame name="Tuesday run" flex="row" w={350} h={76} gap={14} items="center">
        <Frame name="Walk map" w={68} h={68} stroke="#33493F" rounded={4} overflow="hidden">
          <Rectangle name="river art" w={68} h={68} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "84a7e143cd7f95f077261507f21f4556c8472ad8"
            }
          ]} />
        </Frame>
        <Frame name="Body" flex="col" grow={1} gap={3}>
          <Text color="#F4F0E4" size={17} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={21}>Tuesday run</Text>
          <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>4.2 km, 32 min</Text>
        </Frame>
        <Text color="#93E0B4" size={15} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={19}>+240 XP</Text>
        <Icon name="pixelarticons:chevron-right" size={18} color="#AFC1B6" />
      </Frame>
      <Frame name="Monday walk" flex="row" w={350} h={76} gap={14} items="center">
        <Frame name="Walk map" w={68} h={68} stroke="#33493F" rounded={4} overflow="hidden">
          <Rectangle name="old art" w={68} h={68} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "769d4e69761497ee21cc7d9fb0cb2f5a302dcc06"
            }
          ]} />
        </Frame>
        <Frame name="Body" flex="col" grow={1} gap={3}>
          <Text color="#F4F0E4" size={17} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={21}>Monday walk</Text>
          <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>3.2 km, 42 min</Text>
        </Frame>
        <Text color="#93E0B4" size={15} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={19}>+760 XP</Text>
        <Icon name="pixelarticons:chevron-right" size={18} color="#AFC1B6" />
      </Frame>
      <Frame name="Sunday ride" flex="row" w={350} h={76} gap={14} items="center">
        <Frame name="Walk map" w={68} h={68} stroke="#33493F" rounded={4} overflow="hidden">
          <Rectangle name="tivoli art" w={68} h={68} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "84d96d3930c82217301ca30f2703c560b313c38e"
            }
          ]} />
        </Frame>
        <Frame name="Body" flex="col" grow={1} gap={3}>
          <Text color="#F4F0E4" size={17} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={21}>Sunday ride</Text>
          <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>11.7 km, 48 min</Text>
        </Frame>
        <Text color="#93E0B4" size={15} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={19}>+315 XP</Text>
        <Icon name="pixelarticons:chevron-right" size={18} color="#AFC1B6" />
      </Frame>
    </Frame>
    <Frame name="Private" x={20} y={700} flex="row" w={350} gap={8} items="center">
      <Icon name="pixelarticons:lock" size={18} color="#AFC1B6" />
      <Text color="#AFC1B6" font="Atkinson Hyperlegible Next" weight="medium" lineHeight={18}>Private journal</Text>
    </Frame>
    <Frame name="Tab bar" x={12} y={746} flex="row" w={366} h={64} items="center" py={0} px={6} bg="#1E312A" stroke="#33493F" rounded={32}>
      <Frame name="Map tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:map" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Map</Text>
      </Frame>
      <Frame name="Activity tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:human-run" size={24} color="#FFC83D" />
        <Text color="#FFC83D" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Activity</Text>
      </Frame>
      <Frame name="Guild tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:shield" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Guild</Text>
      </Frame>
      <Frame name="Goals tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:flag" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Goals</Text>
      </Frame>
      <Frame name="Profile tab" flex="col" h={52} grow={1} gap={3} justify="center" items="center">
        <Icon name="pixelarticons:user" size={24} color="#AFC1B6" />
        <Text color="#AFC1B6" size={11} font="Atkinson Hyperlegible Next" weight="bold" lineHeight={14}>Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F4F0E4" rounded={3} />
  </Frame>
</Frame>