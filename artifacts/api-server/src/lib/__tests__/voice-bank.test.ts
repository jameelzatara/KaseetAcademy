import { afterEach, describe, expect, it, vi } from "vitest";
const query=vi.hoisted(()=>vi.fn());
vi.mock("@workspace/db",()=>({pool:{query}}));
import { voiceInput } from "../voiceBankInput";
import { requireVoiceEditor, voiceEngineerLogin } from "../voiceBankAuth";
import { requireAdmin } from "../../middlewares/adminAuth";

const file="/api/graduation-projects/media/11111111-1111-4111-8111-111111111111";
const input={name:"صوت اختبار",samples:[{category:"وثائقي",title:"تسجيل",duration:10,audioUrl:file,sortOrder:0}]};
const response=()=>({status:vi.fn().mockReturnThis(),json:vi.fn()}) as any;
afterEach(()=>{vi.unstubAllEnvs();query.mockReset();});

describe("voice input",()=>{
  it("validates homepage settings without letting clients set play counts",()=>{
    const p=voiceInput.parse({...input,title:"وصف",course:"الدورة",homeVisible:true,homeOrder:2,playCount:1000});
    expect(p).toMatchObject({title:"وصف",course:"الدورة",homeVisible:true,homeOrder:2});
    expect(p).not.toHaveProperty("playCount");
    expect(voiceInput.safeParse({...input,homeOrder:-1}).success).toBe(false);
    expect(voiceInput.safeParse({...input,homeVisible:"true"}).success).toBe(false);
    expect(voiceInput.parse(input).homeVisible).toBeUndefined();
  });
  it("permits unknown demographics without inventing them",()=>{
    const p=voiceInput.parse(input);expect(p.gender).toBe("");expect(p.tones).toEqual([]);
  });
  it("requires actual audio and rejects unsafe paths/nonfinite durations",()=>{
    expect(voiceInput.safeParse({...input,samples:[]}).success).toBe(false);
    for(const audioUrl of ["https://evil.example/a.mp3","/api/graduation-projects/media/../../secrets"])
      expect(voiceInput.safeParse({...input,samples:[{...input.samples[0],audioUrl}]}).success).toBe(false);
    for(const duration of [0,-1,NaN,Infinity,86401])
      expect(voiceInput.safeParse({...input,samples:[{...input.samples[0],duration}]}).success).toBe(false);
  });
  it("rejects duplicate sample IDs and invalid role-like metadata",()=>{
    expect(voiceInput.safeParse({...input,samples:[{...input.samples[0],id:1},{...input.samples[0],id:1}]}).success).toBe(false);
    expect(voiceInput.safeParse({...input,gender:"admin"}).success).toBe(false);
  });
});
describe("isolated voice engineer authentication",()=>{
  it("fails explicitly when dedicated secret is missing",async()=>{
    vi.stubEnv("VOICE_ENGINEER_PASSWORD","");
    const res=response();
    await voiceEngineerLogin({ip:"unset",body:{password:"test"}} as any,res);
    expect(res.status).toHaveBeenCalledWith(503);
  });
  it("regenerates session and grants voice access only; rotation revokes it",async()=>{
    vi.stubEnv("VOICE_ENGINEER_PASSWORD","unit-test-only-password");
    const session:any={regenerate:vi.fn(cb=>cb()),save:vi.fn(cb=>cb())};
    const req:any={ip:"valid-test",body:{password:"unit-test-only-password"},session};
    await voiceEngineerLogin(req,response());
    expect(session.regenerate).toHaveBeenCalledOnce();
    expect(session.isAdmin).toBeUndefined();
    const next=vi.fn();await requireVoiceEditor(req,response(),next);expect(next).toHaveBeenCalledOnce();
    const admin=response();await requireAdmin(req,admin,vi.fn());expect(admin.status).toHaveBeenCalledWith(403);
    vi.stubEnv("VOICE_ENGINEER_PASSWORD","unit-test-rotated");
    const blocked=response();await requireVoiceEditor(req,blocked,vi.fn());expect(blocked.status).toHaveBeenCalledWith(401);
  });
  it("rate limits incorrect passwords",async()=>{
    vi.stubEnv("VOICE_ENGINEER_PASSWORD","unit-test-only-password");
    for(let n=0;n<10;n++){
      const res=response();await voiceEngineerLogin({ip:"rate-test",body:{password:"wrong"}} as any,res);
      expect(res.status).toHaveBeenCalledWith(401);
    }
    const res=response();await voiceEngineerLogin({ip:"rate-test",body:{password:"wrong"}} as any,res);
    expect(res.status).toHaveBeenCalledWith(429);
  });
});
