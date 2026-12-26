"""Keep filmed weight shifts, but isolate the two straight punches for the game clock."""
import numpy as np
from scipy.spatial.transform import Rotation


def smooth(x):
    t = np.clip(x, 0, 1)
    return t*t*(3-2*t)


def partial(rot, weight):
    rv = Rotation.from_matrix(rot).as_rotvec()
    return Rotation.from_rotvec(rv * np.asarray(weight).reshape(-1,1)).as_matrix()


def mix(a, b, t):
    p, r = a
    q, s = b
    return p+(q-p)*t, partial(s @ r.transpose(0,2,1), t) @ r


def aim(src, dst):
    a, b = src/np.linalg.norm(src), dst/np.linalg.norm(dst)
    axis = np.cross(a,b)
    theta = np.arctan2(np.linalg.norm(axis), a @ b)
    return Rotation.from_rotvec(axis*theta/max(1.e-6,np.linalg.norm(axis))).as_matrix()


def punch(rest, base, side, power, hook=0.):
    # Plant the feet. Load the striking shoulder with a hip turn and a forward
    # lean. The other arm follows the original capture in its guarding pose.
    p, r = base
    w = smooth((rest[:,1]-.095)/.34)
    yaw = (-3 if side>0 else 28) if not hook else 0
    pitch = 10 if side>0 else 11
    pivot = np.array([0.,.252,.025])
    turn = Rotation.from_euler('yx',[yaw,pitch],degrees=True).as_matrix()
    A = partial(turn, w*power)
    q = pivot + np.einsum('ijk,ik->ij',A,p-pivot)
    q[:,1] -= w*power*.066
    s = A @ r

    # The game skin uses independent surface joints. Transform the fist and
    # claws as a single rigid body, blending only at the shoulder socket.
    if side>0:
        active = [10,49,68,84,128,160,165,187,29]
        root = np.array([.335,.581,.105])
        end = np.array([.397,.426,.357])
        contact = np.array([.035,.268,.656])
        if hook:
            contact = np.array([hook,.34,.657-1.18*hook**2])
    else:
        active = [8,27,60,97,118,126,133,159,107]
        root = np.array([-.335,.581,.105])
        end = np.array([-.404,.438,.423])
        contact = np.array([-.060,.273,.704])
    anchor = active[-1]
    socket = q[anchor]+s[anchor]@(root-rest[anchor])
    M = aim(end-root, contact-socket)
    offset = contact-socket-M@(end-root)
    amount = np.clip((rest[active,2]-.10)/.205,0,1)
    goal = socket + (rest[active]-root) @ M.T + amount[:,None]*offset
    reach = np.full(len(active),power)
    reach[-1] *= .54
    q[active],s[active] = mix((q[active],s[active]),(goal,np.broadcast_to(M,s[active].shape)),reach[:,None])
    return q,s


def fix(rest,jab,cross,spin):
    def frame(seq,i):
        return seq[0][i],seq[1][i]
    def sequence(rows):
        return tuple(np.stack(a) for a in zip(*rows))
    guard=frame(jab,6)
    pre=frame(jab,12)
    # F9 in the original is an extra right punch. It must not precede the
    # left jab or play again during the second jab.
    result=[frame(jab,i) for i in range(7)]
    result+=[mix(guard,pre,t) for t in [.14,.46,.82]]
    result += [punch(rest,frame(jab,i),1,k) for i,k in [(12,.13),(13,.59),(15,1)]]
    result[11] = mix(result[11], mix(result[10],result[12],.60),.64)
    result += [mix(result[11],result[12],.84),mix(result[10],result[11],.72),mix(result[10],pre,.50),mix(pre,guard,.45),guard]
    second = [guard,mix(guard,pre,.27),mix(guard,pre,.86)]
    second += [punch(rest,frame(cross,i),-1,k) for i,k in [(2,.06),(3,.20),(4,.62),(6,1)]]
    second[4]=mix(second[4],mix(second[3],second[6],.25),.64)
    second[5]=mix(second[5],mix(second[3],second[6],.67),.70)
    second += [mix(second[5],second[6],.82),mix(second[4],second[5],.69),second[4],mix(second[3],guard,.25),guard]
    combo = [frame(spin,i) for i in range(len(spin[0]))]
    for i,k,x in [(15,.18,.36),(16,.47,.33),(17,.84,.225),(18,1,.045),(19,.93,-.14),(20,.61,-.28),(21,.25,-.3)]:
        combo[i] = punch(rest,combo[i],1,k,x)
    return sequence(result),sequence(second),sequence(combo)
