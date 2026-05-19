import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Activity, Cpu, HardDrive, Network } from "lucide-react";

const formatBytes = (bytes: number) => {
  if (!bytes || bytes <= 0) return '0 B/s';
  const k = 1024;
  const sizes = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

function App() {
  const [metrics, setMetrics] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    let socket: WebSocket;
    const connect = () => {
      socket = new WebSocket("ws://localhost:8080/metrics");
      socket.onopen = () => setIsConnected(true);
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setMetrics(data);
        } catch (err) {
          console.error("JSON Error:", err);
        }
      };
      socket.onclose = () => {
        setIsConnected(false);
        setTimeout(connect, 2000);
      };
      socket.onerror = () => socket.close();
    };
    connect();
    return () => socket?.close();
  }, []);

  if (!metrics) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-zinc-950 text-white italic">
        <Activity className="h-10 w-10 animate-spin text-blue-600 mr-4" />
        <p className="animate-pulse text-zinc-500 font-mono uppercase tracking-widest">Connecting to C++ Backend...</p>
      </div>
    );
  }

  const ramPercent = metrics.memory?.total_mb > 0 ? (metrics.memory.used_mb / metrics.memory.total_mb) * 100 : 0;
  const swapPercent = metrics.memory?.swap_total > 0 ? (metrics.memory.swap_used / metrics.memory.swap_total) * 100 : 0;
  const cpuTotal = metrics.cpu?.total_usage_percent ?? 0;
  const cpuCores = metrics.cpu?.cores ?? [];

  return (
    <div className="min-h-screen bg-zinc-950 p-6 text-zinc-100 selection:bg-blue-500/30">
      <div className="max-w-6xl mx-auto space-y-6">
        
        <div className="flex items-center justify-between border-b border-zinc-800 pb-6">
          <h1 className="text-3xl font-black tracking-tighter text-white uppercase italic">Core Monitor</h1>
          <Badge variant="outline" className={isConnected ? "text-emerald-500 border-emerald-500/20" : "text-red-500 border-red-500/20"}>
            {isConnected ? "LIVE" : "OFFLINE"}
          </Badge>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* CPU */}
          <Card className="bg-zinc-900 border-zinc-800 shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-[10px] font-black text-zinc-500 uppercase tracking-widest tracking-widest">CPU LOAD</CardTitle>
              <Cpu className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-black text-white mb-2">{cpuTotal.toFixed(1)}%</div>
              <Progress value={cpuTotal} className="h-2 bg-zinc-800" />
              <div className="mt-6 grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                {cpuCores.map((core: number, idx: number) => (
                  <div key={idx} className="h-10 bg-zinc-950 rounded-sm relative overflow-hidden flex items-end border border-zinc-800/50">
                    <div className="w-full bg-blue-600 transition-all duration-700" style={{ height: `${Math.max(core, 4)}%` }} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* MEMORY */}
          <Card className="bg-zinc-900 border-zinc-800 shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">MEMORY</CardTitle>
              <HardDrive className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex justify-between text-[10px] font-bold mb-1 uppercase text-zinc-500">
                  <span>RAM</span><span className="text-emerald-500">{ramPercent.toFixed(1)}%</span>
                </div>
                <Progress value={ramPercent} className="h-2 bg-zinc-800" />
                <div className="mt-1 flex justify-between text-[9px] font-mono text-zinc-600">
                  <span>{Math.round(metrics.memory?.used_mb || 0)} MB</span>
                  <span>{Math.round(metrics.memory?.total_mb || 0)} MB</span>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[10px] font-bold mb-1 uppercase text-zinc-500">
                  <span>SWAP</span><span className="text-orange-500">{swapPercent.toFixed(1)}%</span>
                </div>
                <Progress value={swapPercent} className="h-2 bg-zinc-800" />
                <div className="mt-1 flex justify-between text-[9px] font-mono text-zinc-600">
                  <span>{Math.round(metrics.memory?.swap_used || 0)} MB</span>
                  <span>{Math.round(metrics.memory?.swap_total || 0)} MB</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* NETWORK */}
          <Card className="bg-zinc-900 border-zinc-800 shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">NETWORK</CardTitle>
              <Network className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              <div className="p-3 bg-zinc-950 rounded border border-zinc-800/50">
                <span className="text-[9px] font-black text-purple-500 uppercase block mb-1">Incoming</span>
                <div className="text-2xl font-black">{formatBytes(metrics.network?.rx_bytes_sec || 0)}</div>
              </div>
              <div className="p-3 bg-zinc-950 rounded border border-zinc-800/50 text-zinc-400">
                <span className="text-[9px] font-black text-zinc-600 uppercase block mb-1">Outgoing</span>
                <div className="text-2xl font-black">{formatBytes(metrics.network?.tx_bytes_sec || 0)}</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* TABLE */}
        <Card className="bg-zinc-900 border-zinc-800 shadow-xl overflow-hidden">
          <Table>
            <TableBody>
              {(metrics.processes || []).map((proc: any) => (
                <TableRow key={proc.pid} className="border-zinc-800/50 hover:bg-white/[0.02]">
                  <TableCell className="font-mono text-xs text-zinc-600 w-16">{proc.pid}</TableCell>
                  <TableCell className="font-bold text-sm text-zinc-200">{proc.name}</TableCell>
                  <TableCell className="text-right font-black text-emerald-500 text-sm">
                    {proc.mem_mb} <span className="text-[9px] text-zinc-600 ml-1">MB</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

      </div>
    </div>
  );
}

export default App;
