import assert from 'node:assert';

// Mock types to replace @google/genai dependencies
type MockPart = {
  functionCall?: { name: string; args?: Record<string, unknown> };
  functionResponse?: { name: string; response: Record<string, unknown> };
};
type MockCandidate = {
  content?: { parts?: MockPart[] };
};
type MockResponse = { candidates?: MockCandidate[] };

type VitalSnapshot = { date: string; hr: number };
type ToolArgs = {
  patientId?: string;
  currentMeds?: string[];
  newPrescription?: string;
  reason?: string;
};
type InteractionCheck = { dangerous: boolean; details: string };
type SpecialistQueueEntry = { patientId: string; reason: string; timestamp: string };
type ToolResponse = VitalSnapshot[] | InteractionCheck | { status: string } | { error: string };

const VitalsDB: Record<string, VitalSnapshot[]> = {
  '804': [{ date: '2026-01-01', hr: 72 }, { date: '2026-06-01', hr: 85 }],
};

const MedicalMatrixService = {
  checkInteractions: async (meds: string[], newPrescription: string): Promise<InteractionCheck> => {
    void meds;
    void newPrescription;
    return new Promise((resolve) =>
      setTimeout(
        () => resolve({ dangerous: true, details: 'Interaction between Lisinopril and Metformin detected.' }),
        50,
      ),
    );
  },
};

const SpecialistQueueDB: SpecialistQueueEntry[] = [];

async function handleToolCall(toolCallName: string, args: ToolArgs): Promise<MockPart> {
  let result: ToolResponse;

  try {
    result = await Promise.race([
      new Promise<ToolResponse>(async (resolve) => {
        if (toolCallName === 'fetchLongitudinalVitals') {
          resolve(VitalsDB[args.patientId || ''] || []);
        } else if (toolCallName === 'checkDrugInteractions') {
          const interaction = await MedicalMatrixService.checkInteractions(args.currentMeds || [], args.newPrescription || '');
          resolve(interaction);
        } else if (toolCallName === 'escalateToSpecialist') {
          SpecialistQueueDB.push({
            patientId: args.patientId || 'unknown',
            reason: args.reason || 'unknown',
            timestamp: new Date().toISOString(),
          });
          resolve({ status: 'Escalated to Endocrinology' });
        } else {
          resolve({ error: 'Unknown function' });
        }
      }),
      new Promise<ToolResponse>((_, reject) => setTimeout(() => reject(new Error('Execution timeout')), 3000)),
    ]);
  } catch (error: unknown) {
    result = { error: error instanceof Error ? error.message : 'Unknown error' };
  }

  return {
    functionResponse: {
      name: toolCallName,
      response: result as Record<string, unknown>,
    },
  };
}

async function runSimulationTest() {
  console.log('Running Multi-Tool Function Calling Execution Frame Simulation...\n');

  const turn1Payload: MockResponse = {
    candidates: [{
      content: {
        parts: [{
          functionCall: {
            name: 'fetchLongitudinalVitals',
            args: { patientId: '804' },
          },
        }],
      },
    }],
  };

  const functionCall1 = turn1Payload.candidates?.[0]?.content?.parts?.[0]?.functionCall;
  assert.ok(functionCall1, 'Turn 1 should contain a function call');
  const response1 = await handleToolCall(functionCall1!.name as string, functionCall1!.args as ToolArgs);
  assert.deepStrictEqual(response1.functionResponse?.response, VitalsDB['804']);

  const turn2Payload: MockResponse = {
    candidates: [{
      content: {
        parts: [{
          functionCall: {
            name: 'checkDrugInteractions',
            args: { currentMeds: ['Lisinopril'], newPrescription: 'Metformin' },
          },
        }],
      },
    }],
  };

  const functionCall2 = turn2Payload.candidates?.[0]?.content?.parts?.[0]?.functionCall;
  assert.ok(functionCall2, 'Turn 2 should contain a function call');
  const response2 = await handleToolCall(functionCall2!.name as string, functionCall2!.args as ToolArgs);
  assert.strictEqual((response2.functionResponse?.response as InteractionCheck).dangerous, true);

  const turn3Payload: MockResponse = {
    candidates: [{
      content: {
        parts: [{
          functionCall: {
            name: 'escalateToSpecialist',
            args: { patientId: '804', reason: 'Dangerous interaction with Metformin' },
          },
        }],
      },
    }],
  };

  const functionCall3 = turn3Payload.candidates?.[0]?.content?.parts?.[0]?.functionCall;
  assert.ok(functionCall3, 'Turn 3 should contain a function call');
  const response3 = await handleToolCall(functionCall3!.name as string, functionCall3!.args as ToolArgs);

  assert.strictEqual(SpecialistQueueDB.length, 1);
  assert.strictEqual(SpecialistQueueDB[0].patientId, '804');
  assert.strictEqual((response3.functionResponse?.response as { status: string }).status, 'Escalated to Endocrinology');

  const timeoutResponse = await handleToolCall('slowTask', {} as ToolArgs);
  assert.deepStrictEqual(timeoutResponse.functionResponse?.response, { error: 'Unknown function' });

  console.log('All simulation steps passed cleanly.');
}

runSimulationTest().catch(console.error);
