#!/usr/bin/env python3
"""Regression test for player reachability through the completed city."""
from collections import deque
from pathlib import Path
import math

city = Path("www/city.html").read_text(encoding="utf-8")

def require(condition, message):
    if not condition:
        raise SystemExit("FAIL: " + message)

require("function walkStep(dt)" in city, "third-person movement function must exist")
require("Math.ceil(Math.abs(amount)/.18)" in city, "movement must use collision-safe substeps")
require("const targetSpeed=5.5" in city, "third-person walking should use a realistic paced speed")
require("const playerFace=createExpressiveFace(rig" in city and "face:playerFace" in city,
        "third-person avatar must carry its own high-detail facial rig")
require("o.geometry&&!o.geometry.userData.sharedFace" in city and "o.material&&!o.material.userData.sharedFace" in city,
        "leaving third-person mode must not dispose shared facial resources")
require("w.vx+=(targetVx-w.vx)*response" in city and "w.vz+=(targetVz-w.vz)*response" in city,
        "third-person movement should accelerate and decelerate smoothly")
require("camera.position.lerp(cameraTarget,1-Math.exp(-dt*12))" in city,
        "third-person camera should use damped follow rather than snapping")
require("lostpointercapture" in city and "pointercancel" in city,
        "movement and camera inputs must recover from cancelled/lost touch events")
require("if(document.hidden)resetInput()" in city,
        "backgrounding the app must release virtual joystick input")
require("Math.abs(x)<80&&z>-75&&z<90" in city, "walk bounds must remain explicit")
require("function floorY(x,z)" in city, "raised palace floor and ramp must be represented")
require("add(-54,-16,-4,28)" not in city and "add(39.5,76.5,24.5,61.5)" not in city,
        "oversized neighborhood blockers must stay removed")

# Match the 18 bazaar footprint registrations in city.html.
obstacles = []
def rect(cx, cz, hx, hz, label):
    obstacles.append((cx-hx, cx+hx, cz-hz, cz+hz, label))

for cx, cz, rotation, scale in [(-30,-35.5,0,1), (30,-35.5,0,1), (33.5,0,.0,.68)]:
    c, s = math.cos(rotation), math.sin(rotation)
    for i in range(6):
        lx = (i % 3 - 1) * 9
        lz = (i // 3 - .5) * 17 + 1.1
        wx = cx + (lx*c + lz*s) * scale
        wz = cz + (-lx*s + lz*c) * scale
        hx = (abs(c)*3.3 + abs(s)*4.0) * scale + .55
        hz = (abs(s)*3.3 + abs(c)*4.0) * scale + .55
        rect(wx, wz, hx, hz, "bazaar")

# Well and the four residential buildings around the eastern garden.
rect(17, 23, 2, 2, "well")
for x, z, scale, rotation in [(34,20,1,-.3),(41,25,.85,-.6),(33,31,.9,-.2),(42,34,1,-.5)]:
    c, s = math.cos(rotation), math.sin(rotation)
    hx = abs(c)*2.58*scale + abs(s)*2.28*scale
    hz = abs(s)*2.58*scale + abs(c)*2.28*scale
    rect(x, z, hx, hz, "house")
# The two market gate posts.
rect(-39.2,-14,.65,.65,"gate")
rect(-28.8,-14,.65,.65,"gate")

# Physical wall footprints and their explicit AABBs in solid().
for x1,z1,x2,z2 in [(-46,40,-10,40),(10,40,46,40),(-46,40,-46,-50),(46,40,46,-50),(-46,-50,46,-50)]:
    length = math.hypot(x2-x1, z2-z1)
    dx, dz = (x2-x1)/length, (z2-z1)/length
    hx = abs(dx)*length/2 + abs(dz)
    hz = abs(dz)*length/2 + abs(dx)
    rect((x1+x2)/2,(z1+z2)/2,hx,hz,"wall")
for x1,x2,z1,z2 in [
    (-47,-9.5,38,42),(9.5,47,38,42),(-10,-4.5,37,43),(4.5,10,37,43),
    (-48,-44,-52,42),(44,48,-52,42),(-48,48,-52,-48)
]:
    obstacles.append((x1,x2,z1,z2,"wall"))
# Completed palace and tower footprints.
obstacles.extend([(-13,5,-21,-9.5,"palace"),(-12,12,-45,-31,"tower")])

def floor_y(x, z):
    if abs(x) < 6 and 13 <= z < 23:
        return 4 * (23-z) / 10
    if abs(x) < 23 and -21 < z < 13:
        return 4
    return 0

def clear(x, z, current_y):
    if not (abs(x) < 80 and -75 < z < 90):
        return False
    for x1,x2,z1,z2,_ in obstacles:
        if x+.48 > x1 and x-.48 < x2 and z+.48 > z1 and z-.48 < z2:
            return False
    return abs(floor_y(x,z)-current_y) < 1.2

step = .5
xmin, zmin = -79.5, -74.5
def key(x, z):
    return (round((x-xmin)/step), round((z-zmin)/step))
def pos(k):
    return (xmin+k[0]*step, zmin+k[1]*step)

start = (-28, -18)
start_key = key(*start)
require(clear(*start, 0), "player spawn should not be inside an obstacle")
queue = deque([start_key])
distance = {start_key: 0.0}
directions = [(1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)]
while queue:
    k = queue.popleft()
    x, z = pos(k)
    current_y = floor_y(x,z)
    for dx,dz in directions:
        nxt = (k[0]+dx,k[1]+dz)
        if nxt in distance:
            continue
        nx, nz = pos(nxt)
        if not clear(nx,nz,current_y):
            continue
        if dx and dz:
            if not clear(x+dx*step,z,current_y) or not clear(x,z+dz*step,current_y):
                continue
        distance[nxt] = distance[k] + (step*math.sqrt(2) if dx and dz else step)
        queue.append(nxt)

targets = {
    "western market aisle": (-34.5,-35.5),
    "eastern market aisle": (25.5,-35.5),
    "third bazaar aisle": (30.5,1.0),
    "raised central plaza via ramp": (0,0),
    "western residential quarter": (-35,25),
    "Sasanian iwan": (58,43),
    "scribe position": (9,50),
}
for name, point in targets.items():
    require(key(*point) in distance, "player cannot reach " + name)
print("Walkability regression passed: " + ", ".join(
    name + " " + str(round(distance[key(*point)],1)) + "m"
    for name, point in targets.items()
))
