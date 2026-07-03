import "./App.css";
import { useEffect, useState } from "react";
import { ZoomMtg } from "@zoom/meetingsdk";

ZoomMtg.preLoadWasm();
ZoomMtg.prepareWebSDK();

function App() {
  const authEndpoint = "/";
  const meetingNumber = "7779003263";
  const passWord = "12345";

  const params = new URLSearchParams(window.location.search);
  const userName = params.get("name") ?? "GeriCare User";
  const userEmail = params.get("email") ?? "";
  const userRole = Number(params.get("role") ?? "0");
  const returnUrl = params.get("returnUrl") ?? window.location.origin;

  const [phase, setPhase] = useState<"connecting" | "meeting">("connecting");
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  useEffect(() => {
    getSignature();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen for Flutter shell back-press event
  useEffect(() => {
    const handler = () => {
      if (phase === "meeting") {
        setShowLeaveConfirm(true);
      } else {
        window.location.href = returnUrl;
      }
    };
    window.addEventListener("bridge:backPressed", handler);
    return () => window.removeEventListener("bridge:backPressed", handler);
  }, [phase, returnUrl]);

  const getSignature = async () => {
    try {
      const req = await fetch(authEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meetingNumber: meetingNumber,
          role: userRole,
          videoWebRtcMode: 1,
        }),
      });
      const res = await req.json();
      const signature = res.signature as string;
      startMeeting(signature);
    } catch (e) {
      console.log(e);
    }
  };

  function startMeeting(signature: string) {
    document.getElementById("zmmtg-root")!.style.display = "block";

    ZoomMtg.init({
      leaveUrl: returnUrl,
      patchJsMedia: true,
      leaveOnPageUnload: true,
      success: (success: unknown) => {
        console.log(success);
        ZoomMtg.join({
          signature: signature,
          meetingNumber: meetingNumber,
          passWord: passWord,
          userName: userName,
          userEmail: userEmail,
          tk: "",
          zak: "",
          success: (success: unknown) => {
            console.log(success);
            setPhase("meeting");
          },
          error: (error: unknown) => {
            console.log(error);
          },
        });
      },
      error: (error: unknown) => {
        console.log(error);
      },
    });
  }

  return (
    <div className="App">
      <main>
        <p>Connecting to meeting…</p>
      </main>

      {showLeaveConfirm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            background: "rgba(0,0,0,0.6)",
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "20px",
              padding: "28px 24px",
              width: "100%",
              maxWidth: "320px",
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "50%",
                background: "#FEE2E2",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
                fontSize: "24px",
              }}
            >
              📞
            </div>
            <h3
              style={{
                margin: "0 0 8px",
                fontSize: "18px",
                fontWeight: "700",
                color: "#111",
              }}
            >
              Leave Meeting?
            </h3>
            <p style={{ margin: "0 0 24px", fontSize: "14px", color: "#555" }}>
              Are you sure you want to leave this meeting?
            </p>
            <div style={{ display: "flex", gap: "12px" }}>
              <button
                type="button"
                onClick={() => setShowLeaveConfirm(false)}
                style={{
                  flex: 1,
                  padding: "14px",
                  borderRadius: "14px",
                  border: "1.5px solid #E5E7EB",
                  background: "#fff",
                  fontSize: "14px",
                  fontWeight: "600",
                  color: "#111",
                  cursor: "pointer",
                }}
              >
                Stay
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.href = returnUrl;
                }}
                style={{
                  flex: 1,
                  padding: "14px",
                  borderRadius: "14px",
                  border: "none",
                  background: "#EF4444",
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "#fff",
                  cursor: "pointer",
                }}
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
