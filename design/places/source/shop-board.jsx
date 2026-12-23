<Frame name="The trader and his stall" y={4000} w={1030} h={1060} bg="#123238" rounded={32} overflow="hidden">
  <Frame name="Heading" x={40} y={34} w={950} h={40}>
    <Text color="#F9FAFF" size={28} weight={800} lineHeight={38}>The old trader</Text>
  </Frame>
  <Frame name="Talking" x={40} y={92} w={224} h={232} bg="#1F4A50" rounded={18}>
    <Rectangle name="Trader" x={64} y={18} w={96} h={112} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f49ba67b847f1b3335a0fe6b0b7d59a9a41ae59f"
      }
    ]} />
    <Frame name="Text" x={16} y={142} flex="col" h={82} w={192} gap={4}>
      <Text color="#FFCE51" size={17} weight={800} lineHeight={23}>Talking</Text>
      <Text w={192} color="#F9FAFF" weight={600} lineHeight={19}>He greets you and describes what you try on.</Text>
    </Frame>
  </Frame>
  <Frame name="Happy" x={282} y={92} w={224} h={232} bg="#1F4A50" rounded={18}>
    <Rectangle name="Trader" x={64} y={18} w={96} h={112} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e67c045ca9c3116a2245baf67ad7e635643ec429"
      }
    ]} />
    <Frame name="Text" x={16} y={142} flex="col" h={82} w={192} gap={4}>
      <Text color="#FFCE51" size={17} weight={800} lineHeight={23}>Happy</Text>
      <Text w={192} color="#F9FAFF" weight={600} lineHeight={19}>You bought it, you wear it, or you own it all.</Text>
    </Frame>
  </Frame>
  <Frame name="Waiting" x={524} y={92} w={224} h={232} bg="#1F4A50" rounded={18}>
    <Rectangle name="Trader" x={64} y={18} w={96} h={112} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "a4bb5aadeb45f1fe497ab510f9021a452b93b992"
      }
    ]} />
    <Frame name="Text" x={16} y={142} flex="col" h={82} w={192} gap={4}>
      <Text color="#FFCE51" size={17} weight={800} lineHeight={23}>Waiting</Text>
      <Text w={192} color="#F9FAFF" weight={600} lineHeight={19}>He is counting, or you need more coins.</Text>
    </Frame>
  </Frame>
  <Frame name="Sorry" x={766} y={92} w={224} h={232} bg="#1F4A50" rounded={18}>
    <Rectangle name="Trader" x={64} y={18} w={96} h={112} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ec2e9c736f8563ee353aea78dc76d5121519bb7f"
      }
    ]} />
    <Frame name="Text" x={16} y={142} flex="col" h={82} w={192} gap={4}>
      <Text color="#FFCE51" size={17} weight={800} lineHeight={23}>Sorry</Text>
      <Text w={192} color="#F9FAFF" weight={600} lineHeight={19}>Something went wrong. The text below says what.</Text>
    </Frame>
  </Frame>
  <Frame name="Heading" x={40} y={354} w={950} h={40}>
    <Text color="#F9FAFF" size={28} weight={800} lineHeight={38}>His stall</Text>
  </Frame>
  <Frame name="Opening" x={40} y={410} w={304} h={286} bg="#1F4A50" rounded={18} overflow="hidden">
    <Frame name="Stall" w={304} h={196} overflow="hidden">
      <Rectangle name="Scene" x={-1} y={-104} w={306} h={428} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "2689cedbbc5dcb95d044912db08e2c5060e3da0b"
        }
      ]} />
    </Frame>
    <Frame name="Text" x={16} y={208} flex="col" h={70} w={272} gap={4}>
      <Text color="#FFCE51" size={17} weight={800} lineHeight={23}>Opening</Text>
      <Text w={272} color="#F9FAFF" weight={600} lineHeight={19}>The shutter rolls up when the shop has loaded.</Text>
    </Frame>
  </Frame>
  <Frame name="Open" x={363} y={410} w={304} h={286} bg="#1F4A50" rounded={18} overflow="hidden">
    <Frame name="Stall" w={304} h={196} overflow="hidden">
      <Rectangle name="Scene" x={-1} y={-104} w={306} h={428} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f861b67ed6a8a5a0be72818812e2194e1ae0e88c"
        }
      ]} />
    </Frame>
    <Frame name="Text" x={16} y={208} flex="col" h={70} w={272} gap={4}>
      <Text color="#FFCE51" size={17} weight={800} lineHeight={23}>Open</Text>
      <Text w={272} color="#F9FAFF" weight={600} lineHeight={19}>The goods hang by type. Drag the rail for more.</Text>
    </Frame>
  </Frame>
  <Frame name="Closed" x={686} y={410} w={304} h={286} bg="#1F4A50" rounded={18} overflow="hidden">
    <Frame name="Stall" w={304} h={196} overflow="hidden">
      <Rectangle name="Scene" x={-1} y={-104} w={306} h={428} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f03ede471353822d3f042ffabf3ea85f0de98812"
        }
      ]} />
    </Frame>
    <Frame name="Text" x={16} y={208} flex="col" h={70} w={272} gap={4}>
      <Text color="#FFCE51" size={17} weight={800} lineHeight={23}>Closed</Text>
      <Text w={272} color="#F9FAFF" weight={600} lineHeight={19}>Without a connection the shutter stays down.</Text>
    </Frame>
  </Frame>
  <Frame name="Heading" x={40} y={726} w={950} h={40}>
    <Text color="#F9FAFF" size={28} weight={800} lineHeight={38}>What moves</Text>
  </Frame>
  <Frame name="Try on" x={40} y={782} w={950} h={36}>
    <Frame name="Name" w={150} h={24}>
      <Text color="#FFCE51" size={16} weight={800} lineHeight={22}>Try on</Text>
    </Frame>
    <Frame name="Detail" x={160} w={790} h={24}>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={22}>The thing leaves its hook and lands on you in the mirror, 200 ms. Light haptic.</Text>
    </Frame>
  </Frame>
  <Frame name="Take off" x={40} y={822} w={950} h={36}>
    <Frame name="Name" w={150} h={24}>
      <Text color="#FFCE51" size={16} weight={800} lineHeight={22}>Take off</Text>
    </Frame>
    <Frame name="Detail" x={160} w={790} h={24}>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={22}>It goes back to its hook the same way.</Text>
    </Frame>
  </Frame>
  <Frame name="The trader" x={40} y={862} w={950} h={36}>
    <Frame name="Name" w={150} h={24}>
      <Text color="#FFCE51" size={16} weight={800} lineHeight={22}>The trader</Text>
    </Frame>
    <Frame name="Detail" x={160} w={790} h={24}>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={22}>He blinks now and then. His mouth moves while his words appear, half a second at most.</Text>
    </Frame>
  </Frame>
  <Frame name="Buy" x={40} y={902} w={950} h={36}>
    <Frame name="Name" w={150} h={24}>
      <Text color="#FFCE51" size={16} weight={800} lineHeight={22}>Buy</Text>
    </Frame>
    <Frame name="Detail" x={160} w={790} h={24}>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={22}>Coins hop from the counter into his box, 400 ms, only after the server says yes. Success haptic.</Text>
    </Frame>
  </Frame>
  <Frame name="Wear it" x={40} y={942} w={950} h={36}>
    <Frame name="Name" w={150} h={24}>
      <Text color="#FFCE51" size={16} weight={800} lineHeight={22}>Wear it</Text>
    </Frame>
    <Frame name="Detail" x={160} w={790} h={24}>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={22}>You hop once in the mirror. Success haptic.</Text>
    </Frame>
  </Frame>
  <Frame name="Reduce Motion" x={40} y={982} w={950} h={36}>
    <Frame name="Name" w={150} h={24}>
      <Text color="#FFCE51" size={16} weight={800} lineHeight={22}>Reduce Motion</Text>
    </Frame>
    <Frame name="Detail" x={160} w={790} h={24}>
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={22}>Nothing moves. Pictures and words change at once.</Text>
    </Frame>
  </Frame>
</Frame>