<Frame name="Shop · With a keeper" x={450} y={1000} flex="row" gap={60}>
  <Frame name="Shop · Trying on" w={390} h={844} bg="#123238" rounded={44} overflow="hidden">
    <Rectangle name="Stall scene" x={-1} w={392} h={544} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "c5170fc6b3d72b936450d37a3b4f42c9bdcaec9f"
      }
    ]} />
    <Rectangle name="Straw hat" x={22} y={186} w={92} h={92} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "293b79567087dff0750080be48ada168612b75b4"
      }
    ]} />
    <Rectangle name="Goggle cap" x={106} y={186} w={92} h={92} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "1a3b8d5c406e581330eb961e28b5c4ae469a66fb"
      }
    ]} />
    <Rectangle name="Rain slicker" x={207} y={200} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "556d88dbeb60c8a057957839c0382775329ad3cb"
      }
    ]} />
    <Rectangle name="Star coat" x={291} y={200} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "dac28a0a0de97224080c3e2567ea8b66af9995f5"
      }
    ]} />
    <Frame name="Price 90" x={38} y={266} flex="row" w={60} h={26} gap={5} justify="center" items="center" bg="#FFF0C2" stroke="#17131F" strokeWidth={2} rounded={6}>
      <Rectangle name="Coin" w={14} h={14} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#33191F" weight={800} lineHeight={18}>90</Text>
    </Frame>
    <Frame name="Price 150" x={122} y={266} flex="row" w={60} h={26} gap={5} justify="center" items="center" bg="#FFF0C2" stroke="#17131F" strokeWidth={2} rounded={6}>
      <Rectangle name="Coin" w={14} h={14} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#33191F" weight={800} lineHeight={18}>150</Text>
    </Frame>
    <Frame name="Price 160" x={206} y={266} flex="row" w={60} h={26} gap={5} justify="center" items="center" bg="#FFF0C2" stroke="#17131F" strokeWidth={2} rounded={6}>
      <Rectangle name="Coin" w={14} h={14} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#33191F" weight={800} lineHeight={18}>160</Text>
    </Frame>
    <Frame name="Price 300" x={290} y={266} flex="row" w={60} h={26} gap={5} justify="center" items="center" bg="#FFF0C2" stroke="#17131F" strokeWidth={2} rounded={6}>
      <Rectangle name="Coin" w={14} h={14} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#33191F" weight={800} lineHeight={18}>300</Text>
    </Frame>
    <Rectangle name="You, in the mirror" x={53} y={384} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "031d3ca61af5ace2b7c60ddfc260b2895b79c86d"
      }
    ]} />
    <Rectangle name="Shopkeeper" x={280} y={313} w={108} h={100} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ace1569215b59b0dc0cfdcc26ae6a936af16f786"
      }
    ]} />
    <Frame name="Speech bubble" x={152} y={312} w={148} h={68}>
      <Rectangle name="Bubble" x={-8} w={160} h={68} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "895d90d912a825f10bbe5b316bbdc6f79b2e53a2"
        }
      ]} />
      <Frame name="Words" x={-8} flex="col" h={66} w={148} justify="center" items="center">
        <Text color="#33191F" size={15} weight={800} lineHeight={20}>Nice and warm!</Text>
        <Text color="#33191F" size={15} weight={800} lineHeight={20}>It suits you.</Text>
      </Frame>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Header" x={12} y={56} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Back and title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={26} weight={800} lineHeight={34}>Shop</Text>
      </Frame>
      <Frame name="Coins" flex="row" h={44} gap={7} items="center" py={0} px={14} bg="#123238" rounded={22}>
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
        <Text color="#FFCE51" size={16} weight="bold" lineHeight={21}>410</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={552} flex="row" w={350} h={44} items="center" p={3} bg="#1F4A50" rounded={14}>
      <Frame name="All" flex="row" w={86} h={38} justify="center" items="center" bg="#3A6E72" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>All</Text>
      </Frame>
      <Frame name="Head" flex="row" w={86} h={38} justify="center" items="center" bg="#1F4A50" rounded={11}>
        <Text color="#C6E0DE" size={15} weight="bold" lineHeight={20}>Head</Text>
      </Frame>
      <Frame name="Outfit" flex="row" w={86} h={38} justify="center" items="center" bg="#1F4A50" rounded={11}>
        <Text color="#C6E0DE" size={15} weight="bold" lineHeight={20}>Outfit</Text>
      </Frame>
      <Frame name="Pack" flex="row" w={86} h={38} justify="center" items="center" bg="#1F4A50" rounded={11}>
        <Text color="#C6E0DE" size={15} weight="bold" lineHeight={20}>Pack</Text>
      </Frame>
    </Frame>
    <Frame name="Item" x={20} y={612} flex="row" w={350} h={50} justify="between" items="center">
      <Frame name="Text" flex="col" gap={2}>
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>Star beanie</Text>
        <Text color="#C6E0DE" weight={600} lineHeight={18}>You’ll have 290 coins left</Text>
      </Frame>
      <Frame name="Take off" flex="row" h={44} items="center" py={0} px={16} bg="#1F4A50" rounded={14}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Take off</Text>
      </Frame>
    </Frame>
    <Frame name="Main button" x={20} y={678} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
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
      <Text color="#141821" size={17} weight="bold" lineHeight={22}>Buy for 120 coins</Text>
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
  <Frame name="Shop · Bought" w={390} h={844} bg="#123238" rounded={44} overflow="hidden">
    <Rectangle name="Stall scene" x={-1} w={392} h={544} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "c5170fc6b3d72b936450d37a3b4f42c9bdcaec9f"
      }
    ]} />
    <Rectangle name="Straw hat" x={22} y={186} w={92} h={92} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "293b79567087dff0750080be48ada168612b75b4"
      }
    ]} />
    <Rectangle name="Goggle cap" x={106} y={186} w={92} h={92} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "1a3b8d5c406e581330eb961e28b5c4ae469a66fb"
      }
    ]} />
    <Rectangle name="Rain slicker" x={207} y={200} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "556d88dbeb60c8a057957839c0382775329ad3cb"
      }
    ]} />
    <Rectangle name="Star coat" x={291} y={200} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "dac28a0a0de97224080c3e2567ea8b66af9995f5"
      }
    ]} />
    <Frame name="Price 90" x={38} y={266} flex="row" w={60} h={26} gap={5} justify="center" items="center" bg="#FFF0C2" stroke="#17131F" strokeWidth={2} rounded={6}>
      <Rectangle name="Coin" w={14} h={14} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#33191F" weight={800} lineHeight={18}>90</Text>
    </Frame>
    <Frame name="Price 150" x={122} y={266} flex="row" w={60} h={26} gap={5} justify="center" items="center" bg="#FFF0C2" stroke="#17131F" strokeWidth={2} rounded={6}>
      <Rectangle name="Coin" w={14} h={14} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#33191F" weight={800} lineHeight={18}>150</Text>
    </Frame>
    <Frame name="Price 160" x={206} y={266} flex="row" w={60} h={26} gap={5} justify="center" items="center" bg="#FFF0C2" stroke="#17131F" strokeWidth={2} rounded={6}>
      <Rectangle name="Coin" w={14} h={14} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#33191F" weight={800} lineHeight={18}>160</Text>
    </Frame>
    <Frame name="Price 300" x={290} y={266} flex="row" w={60} h={26} gap={5} justify="center" items="center" bg="#FFF0C2" stroke="#17131F" strokeWidth={2} rounded={6}>
      <Rectangle name="Coin" w={14} h={14} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#33191F" weight={800} lineHeight={18}>300</Text>
    </Frame>
    <Rectangle name="You, in the mirror" x={53} y={384} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "031d3ca61af5ace2b7c60ddfc260b2895b79c86d"
      }
    ]} />
    <Rectangle name="Shopkeeper" x={280} y={313} w={108} h={100} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ace1569215b59b0dc0cfdcc26ae6a936af16f786"
      }
    ]} />
    <Frame name="Speech bubble" x={152} y={312} w={148} h={68}>
      <Rectangle name="Bubble" x={-8} w={160} h={68} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "895d90d912a825f10bbe5b316bbdc6f79b2e53a2"
        }
      ]} />
      <Frame name="Words" x={-8} flex="col" h={66} w={148} justify="center" items="center">
        <Text color="#33191F" size={15} weight={800} lineHeight={20}>All yours!</Text>
        <Text color="#33191F" size={15} weight={800} lineHeight={20}>Walk far in it.</Text>
      </Frame>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Header" x={12} y={56} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Back and title" flex="row" items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={26} weight={800} lineHeight={34}>Shop</Text>
      </Frame>
      <Frame name="Coins" flex="row" h={44} gap={7} items="center" py={0} px={14} bg="#123238" rounded={22}>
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
        <Text color="#FFCE51" size={16} weight="bold" lineHeight={21}>290</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={552} flex="row" w={350} h={44} items="center" p={3} bg="#1F4A50" rounded={14}>
      <Frame name="All" flex="row" w={86} h={38} justify="center" items="center" bg="#3A6E72" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>All</Text>
      </Frame>
      <Frame name="Head" flex="row" w={86} h={38} justify="center" items="center" bg="#1F4A50" rounded={11}>
        <Text color="#C6E0DE" size={15} weight="bold" lineHeight={20}>Head</Text>
      </Frame>
      <Frame name="Outfit" flex="row" w={86} h={38} justify="center" items="center" bg="#1F4A50" rounded={11}>
        <Text color="#C6E0DE" size={15} weight="bold" lineHeight={20}>Outfit</Text>
      </Frame>
      <Frame name="Pack" flex="row" w={86} h={38} justify="center" items="center" bg="#1F4A50" rounded={11}>
        <Text color="#C6E0DE" size={15} weight="bold" lineHeight={20}>Pack</Text>
      </Frame>
    </Frame>
    <Frame name="Item" x={20} y={612} flex="row" w={350} h={50} justify="between" items="center">
      <Frame name="Text" flex="col" gap={2}>
        <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>Star beanie</Text>
        <Text color="#88EDC0" weight={600} lineHeight={18}>In your collection</Text>
      </Frame>
      <Icon name="lucide:circle-check" size={28} color="#88EDC0" />
    </Frame>
    <Frame name="Main button" x={20} y={678} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:shirt" size={20} color="#141821" />
      <Text color="#141821" size={17} weight="bold" lineHeight={22}>Wear it now</Text>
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