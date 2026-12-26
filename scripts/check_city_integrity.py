#!/usr/bin/env python3
"""Static regression checks for the ancient-city bazaar and pedestrian systems."""
from pathlib import Path
world = Path("www/city-world.js").read_text(encoding="utf-8")
city = Path("www/city.html").read_text(encoding="utf-8")
def require(condition, message):
    if not condition: raise SystemExit("CITY CHECK FAILED: " + message)
registry = world.find("const addCrowdObstacle=")
first_use = world.find("addCrowdObstacle(")
require(registry >= 0 and first_use > registry, "crowd collision registry must precede its first use")
require(world.count("{name:'") == 18, "expected 18 named city-world shops")
require("shopLabel(shopCatalog[district*6+i].name)" in world, "every city-world shop must display its Persian name")
require("addShopStock(quarter,x,z,shopCatalog[district*6+i].kind)" in world, "every city-world shop must display trade-specific stock")
require("px< -43||px>43||pz< -47||pz>37" in world, "living citizens must remain inside the city wall line")
require("crowdPathBlocked(oldX,oldZ,x,z)" in world, "living citizens must use swept collision to avoid tunnelling")
require("const isCrowdBlocked=" in world, "city citizens must avoid registered obstacles")
require("stage([-34,-14],g=>" in city and "بازار شهر" in city,
        "public market entrance must be placed in the town, outside the palace enclosure")
require("const bazaarCenters=[[-34,-23,0,.56],[34,-23,0,.56],[34,0,0,.56]]" in world,
        "all 18 shops must use the relocated side-market districts")
require("const x=(i%3-1)*12, z=(Math.floor(i/3)-.5)*17;" in world,
        "bazaar stalls must leave walkable pedestrian aisles")
require("bazaarPalaceOverlaps" in world and "bazaarRiverViolations" in world and "bazaarMinRiverClearance" in world,
        "runtime must measure complete market footprints against the palace and river")
require("applyCinematicPbr" in world and "assets/pbr/" in world,
        "cinematic PBR asset maps must be loaded by the actual city materials")
require("vendorSpots.push({quarter,x,z,district" in world and "const vendors=[]" in world,
        "all 18 bazaar stalls must receive a shopkeeper")
require("vendorCount:vendors.length" in world and "animatedVendorCount:vendors.filter" in world,
        "shopkeeper population and animation must be measured by runtime diagnostics")
require("createExpressiveFace(g" in world and "faceCount:citizens.filter(c=>!!c.face).length+vendors.length" in world,
        "every market attendant and citizen should receive an expressive face rig")
require("skinMap,bumpMap,geo" in world and "bumpScale:.012" in world,
        "high detail skin material should include procedural pore and bump texture")
require("spot.z+3.45" in world and "vendorsOutsideShopWall:vendors.filter(v=>v.g.position.z-v.stallZ>=3.2).length" in world,
        "shopkeepers must be positioned outside solid storefront walls and checked at runtime")
require("const crowdCount=Math.floor((isMobile?56:44)*quality)" in world and "spot.district===2" in world,
        "mobile/desktop crowd and close-up vendor detail must use adaptive geometry budgets")
require("spawned});" in world and "c.g.visible=c.spawned&&" in world,
        "failed citizen spawns must remain hidden after camera culling")
require("modular_fort_01" not in world and "modular_fort_01" not in city,
        "unused non-Iranian modular fort assets must not return to the city")
require("addCrowdObstacle(wx,wz,hx,hz)" in world and "addPedestrianObstacle(wx,wz,hx,hz,0)" in city,
        "crowd, townspeople and player must share full stall collision footprints")
require("pedestrianBlocked(px+ox,pz+oz,.42)" in city,
        "pedestrian collision must account for parent-group world offsets")
require("const townBazaars=" in city and "addPedestrianObstacle(wx,wz,hx,hz,0)" in city,
        "18 market stall bounds must be registered before NPC/player movement")
require("addPedestrianObstacle" in city and "pedestrianObstacles.forEach" in city, "player collision must include registered structures")
require("x+.48>b[0]&&x-.48<b[1]" in city and "z+.48>b[2]&&z-.48<b[3]" in city,
        "avatar collision must account for body radius on both axes")
require("add(-54,-16,-4,28)" not in city and "add(39.5,76.5,24.5,61.5)" not in city,
        "legacy neighborhood-wide collision rectangles must not return")
scribe = city.split("function dabir3d(){", 1)[1].split("const scribe=", 1)[0]
require("g.scale.setScalar(2);" in scribe and "scene.add(g);" in scribe,
        "the cinematic scribe must be scaled and attached to the scene")
require("createExpressiveFace" in city and "quality:'hero'" in city,
        "the scribe must use the shared hero-grade face rig")
require("const faceRig=createExpressiveFace(g" in city and "h.faceRig?.update(t,0)" in city,
        "story NPCs must use animated shared face rigs, not static primitive faces")
require("const playerFace=createExpressiveFace(rig" in city and "w.face.update(w.n,w.who?1:0)" in city,
        "the third-person player must use and animate the same detailed face system")
require("const scribe=dabir3d();scribe.g.position.set(9,0,50)" in city,
        "the scribe must remain at the intended city location")
require("talk();scribeSpeech=1.55" in city,
        "the scribe should animate speech when a new story line is presented")
require("walk={x:-20,z:-24" in city, "third-person mode must start in the clear market approach, never inside a stall")
require("Math.ceil(Math.abs(amount)/.18)" in city and "const movedX=moveAxis(dx,'x'),movedZ=moveAxis(dz,'z')" in city,
        "avatar movement must use small swept collision steps to prevent tunnelling")
require("if(Math.abs(movedX-dx)>.025)w.vx=0" in city and "if(Math.abs(movedZ-dz)>.025)w.vz=0" in city,
        "blocked player movement must not accumulate inertia against walls")
# Verify the full rotated/scaled footprints of all 18 stalls fit inside the town wall.
import math
centers = [(-34,-23,0,.56),(34,-23,0,.56),(34,0,0,.56)]
for cx,cz,rotation,scale in centers:
    c,s = math.cos(rotation),math.sin(rotation)
    for i in range(6):
        lx=(i%3-1)*12
        lz=(i//3-.5)*17+1.1
        wx=cx+(lx*c+lz*s)*scale
        wz=cz+(-lx*s+lz*c)*scale
        hx=(abs(c)*3.45+abs(s)*5.2)*scale+.3
        hz=(abs(s)*3.45+abs(c)*5.2)*scale+.3
        require(wx-hx >= -46 and wx+hx <= 46 and wz-hz >= -50 and wz+hz <= 40,
                "a bazaar stall is outside the city wall")
        overlaps_palace = wx+hx > -23.5 and wx-hx < 23.5 and wz+hz > -21.5 and wz-hz < 13.5
        require(not overlaps_palace, "a bazaar stall overlaps the palace enclosure")

# Sample the canal centerline and measure clearance from the complete shop/awning/counter AABB.
river_controls = [(-118,-52),(-76,-42),(-36,-54),(8,-39),(50,-48),(110,-28)]
river_points = []
for p1,p2 in zip(river_controls,river_controls[1:]):
    for k in range(41):
        t=k/40
        river_points.append((p1[0]+(p2[0]-p1[0])*t,p1[1]+(p2[1]-p1[1])*t))
for cx,cz,rotation,scale in centers:
    c,s=math.cos(rotation),math.sin(rotation)
    for i in range(6):
        lx=(i%3-1)*12
        lz=(i//3-.5)*17+1.1
        wx=cx+(lx*c+lz*s)*scale
        wz=cz+(-lx*s+lz*c)*scale
        hx=(abs(c)*3.45+abs(s)*5.2)*scale+.3
        hz=(abs(s)*3.45+abs(c)*5.2)*scale+.3
        clearance=min(math.hypot(max(abs(px-wx)-hx,0),max(abs(pz-wz)-hz,0)) for px,pz in river_points)
        require(clearance > 7.5, "a bazaar stall or awning enters the river/bank safety buffer")
print("City integrity checks passed: 18 stocked markets inside the walls, palace and river buffers, safe aisles, swept crowd collision and avatar collision.")
