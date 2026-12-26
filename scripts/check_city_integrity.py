#!/usr/bin/env python3
"""Static regression checks for the ancient-city bazaar and pedestrian systems."""
from pathlib import Path
world = Path("www/city-world.js").read_text(encoding="utf-8")
city = Path("www/city.html").read_text(encoding="utf-8")
def require(condition, message):
    if not condition: raise SystemExit("CITY CHECK FAILED: " + message)
registry = world.find("const crowdObstacles=[]")
first_registration = world.find("addCrowdObstacle(cx+")
require(registry >= 0 and first_registration > registry, "crowd collision registry must precede bazaar registration")
require(world.count("{name:'") == 18, "expected 18 named city-world shops")
require("shopLabel(shopCatalog[district*6+i].name)" in world, "every city-world shop must display its Persian name")
require("addShopStock(quarter,x,z,shopCatalog[district*6+i].kind)" in world, "every city-world shop must display trade-specific stock")
require("const isCrowdBlocked=" in world and "if(isCrowdBlocked(x,z))" in world, "city citizens must avoid registered obstacles")
require("stage([-28,-30],g=>" in city and "g.position.set(-28,0,-30)" in city,
        "public market and its construction marker must be inside city walls but outside palace court")
require("addPedestrianObstacle(-28+x,-30+z,2.75,2.45,6)" in city,
        "market stall collision bounds must use relocated world coordinates")
for name in ("نان سنگک", "پارچه و دیبا", "زرگری", "سفال و کوزه", "ادویه‌فروشی", "میوه و خشکبار"):
    require(name in city, "missing town-market sign: " + name)
require("pedestrianBlocked(px+ox,pz+oz,.42)" in city,
        "pedestrian collision must account for parent-group world offsets")
require("addPedestrianObstacle" in city and "pedestrianObstacles.forEach" in city, "player collision must include registered structures")
require("x+.48>b[0]&&x-.48<b[1]" in city and "z+.48>b[2]&&z-.48<b[3]" in city,
        "avatar collision must account for body radius on both axes")
require("walk={x:-28,z:-18" in city, "third-person mode must start inside the town near the public market")
require("Math.ceil(Math.abs(amount)/.18)" in city and "moveAxis(dx,'x');moveAxis(dz,'z')" in city,
        "avatar movement must use small swept collision steps to prevent tunnelling")
print("City integrity checks passed: 18 named shops, stocked displays, relocated market, pedestrian avoidance and avatar collision.")
